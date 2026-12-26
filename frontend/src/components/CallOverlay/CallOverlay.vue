<template>
  <view v-if="call.isActive" class="call-overlay" :class="{ 'call-overlay--video': call.isVideo, 'call-overlay--stream': call.isVideo && call.remoteStream }">
    <!-- 视频通话：远端全屏 + 本地小窗（容器内容由 JS 挂载原生 video，避免 uni-video 控制条） -->
    <view v-if="call.isVideo" ref="remoteVideo" class="call-video"></view>
    <view v-if="call.isVideo && call.localStream" ref="localVideo" class="call-video-local" :class="{ 'call-video-local--off': call.cameraOff }"></view>

    <!-- 语音通话 / 无远端画面时：对方头像（振铃等待时带扩散脉冲环，呼应铃声节奏） -->
    <view v-if="!call.isVideo || !call.remoteStream" class="call-audio-face" :class="{ 'call-audio-face--ringing': call.status === 'incoming' || call.status === 'outgoing' }">
      <AppAvatar
        :src="getMediaUrl((contactsStore.friends.find(x => x._id === call.peerId) || call.peerInfo).avatar)"
        :background="getAvatarGradient(call.peerInfo.nickname ? call.peerInfo : { nickname: peerName })"
        :text="getAvatarText(call.peerInfo.nickname ? call.peerInfo : { nickname: peerName })"
        size="200rpx"
        radius="50%"
        font-size="80rpx"
        :blur="true"
      />
    </view>

    <view class="call-info">
      <text class="call-name">{{ peerName }}</text>
      <text class="call-state">{{ stateText }}</text>
    </view>

    <!-- 按钮区：振铃态（来电=接听/拒绝；去电=取消）与通话态（静音/摄像头/挂断） -->
    <view class="call-actions">
      <template v-if="call.status === 'incoming'">
        <view class="call-btn call-btn-danger" @click="call.rejectCall()">
          <uni-icons type="closeempty" size="52rpx" color="#FFFFFF" />
          <text class="call-btn-label">拒绝</text>
        </view>
        <view class="call-btn call-btn-ok" @click="call.acceptCall()">
          <uni-icons type="phone-filled" size="52rpx" color="#FFFFFF" />
          <text class="call-btn-label">接听</text>
        </view>
      </template>
      <template v-else-if="call.status === 'outgoing'">
        <view class="call-btn call-btn-danger" @click="call.hangup()">
          <uni-icons type="closeempty" size="52rpx" color="#FFFFFF" />
          <text class="call-btn-label">取消</text>
        </view>
      </template>
      <template v-else>
        <view class="call-btn" :class="{ 'call-btn-off': call.muted }" @click="call.toggleMute()">
          <uni-icons :type="call.muted ? 'micoff-filled' : 'mic-filled'" size="48rpx" color="#FFFFFF" />
          <text class="call-btn-label">{{ call.muted ? '已静音' : '静音' }}</text>
        </view>
        <view v-if="call.isVideo" class="call-btn" :class="{ 'call-btn-off': call.cameraOff }" @click="call.toggleCamera()">
          <uni-icons type="videocam-filled" size="48rpx" color="#FFFFFF" />
          <text class="call-btn-label">{{ call.cameraOff ? '开启' : '摄像头' }}</text>
        </view>
        <view class="call-btn call-btn-danger" @click="call.hangup()">
          <uni-icons type="phone-filled" size="48rpx" color="#FFFFFF" style="transform: rotate(135deg);" />
          <text class="call-btn-label">挂断</text>
        </view>
      </template>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch, watchPostEffect } from 'vue';
import { useCallStore } from '@/store/call';
import AppAvatar from '@/components/AppAvatar/AppAvatar.vue';
import { getMediaUrl, getAvatarGradient, getAvatarText } from '@/utils/format';
import { useContactsStore } from '@/store/contacts';

const call = useCallStore();
const contactsStore = useContactsStore();

// 来电者显示名：通讯录拉取完成后能自动刷新（peerInfo 只是来电瞬间快照）
const peerName = computed(() => {
  void contactsStore.friends.length;
  const f = contactsStore.friends.find(x => x._id === call.peerId);
  if (f) return f.remark || f.nickname || f.username;
  return call.peerInfo.nickname || call.peerInfo.username || '好友';
});

const remoteVideo = ref(null);
const localVideo = ref(null);

// #ifdef H5
// 绑定当前浮层的节点，路由切换后已接通的通话也能恢复画面。
const watchStream = (target, stream) => {
  watchPostEffect((onCleanup) => {
    const box = target.value?.$el || target.value;
    const source = stream();
    if (!box || !source) return;
    let video = box.querySelector('video');
    if (!video) {
      video = document.createElement('video');
      video.autoplay = true;
      video.playsInline = true;
      video.muted = true;
      box.appendChild(video);
    }
    video.srcObject = source;
    video.play().catch(() => {});
    onCleanup(() => { video.srcObject = null; });
  });
};

watchStream(remoteVideo, () => call.remoteStream);
watchStream(localVideo, () => call.localStream);
// #endif

// 只有已接通的通话需要计时，离开页面时由 Vue 清理计时器。
const tick = ref(0);
watch(() => call.status === 'connected' && call.connState === 'connected', (connected, _, onCleanup) => {
  if (!connected) return;
  const ticker = setInterval(() => { tick.value++; }, 1000);
  onCleanup(() => clearInterval(ticker));
}, { immediate: true });

const stateText = computed(() => {
  void tick.value; // 依赖每秒 tick，驱动已接通时的时长刷新
  if (call.status === 'incoming') return call.isVideo ? '邀请你视频通话' : '邀请你语音通话';
  if (call.status === 'outgoing') return '等待对方接听…';
  if (call.status === 'connected') {
    if (call.connState === 'connected') {
      const sec = Math.floor((Date.now() - call.startedAt) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      return `${mm}:${ss}`;
    }
    return '正在连接…';
  }
  return '';
});
</script>

<style scoped>
.call-overlay {
  position: fixed;
  inset: 0;
  z-index: 99999;
  background: var(--color-bg-gradient);
  display: flex;
  flex-direction: column;
  align-items: center;
  animation: callIn 220ms var(--ease-settle);
}

@keyframes callIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.call-overlay--video {
  background: #000;
}

.call-video,
.call-video-local {
  position: absolute;
  overflow: hidden;
}

.call-video {
  inset: 0;
}

.call-video :deep(video),
.call-video-local :deep(video) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.call-video-local {
  right: 24rpx;
  top: calc(24rpx + env(safe-area-inset-top));
  width: min(26vw, 220rpx);
  aspect-ratio: 3 / 4;
  border-radius: var(--radius-lg);
  border: 2rpx solid rgba(255, 255, 255, 0.4);
  box-shadow: var(--shadow-lg);
  z-index: 2;
}

.call-video-local--off :deep(video) {
  visibility: hidden;
}

.call-video-local--off {
  background: var(--color-card-solid);
}

.call-audio-face {
  margin-top: clamp(72rpx, 17vh, 240rpx);
  position: relative;
  z-index: 1;
  border-radius: 50%;
}

/* 振铃等待：头像外两道错相位扩散环（来电/去电一致的"等待接听"信号） */
.call-audio-face--ringing::before,
.call-audio-face--ringing::after {
  content: '';
  position: absolute;
  inset: -6rpx;
  border-radius: 50%;
  border: 3rpx solid var(--color-primary-light);
  animation: callRing 1.8s var(--ease-settle) infinite;
  pointer-events: none;
}

.call-audio-face--ringing::after {
  animation-delay: 0.9s;
}

@keyframes callRing {
  0% { transform: scale(1); opacity: 0.5; }
  100% { transform: scale(1.42); opacity: 0; }
}

.call-info {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 40rpx;
  max-width: 80%;
  min-width: 0;
}

.call-overlay--video .call-info {
  color: #fff;
  text-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.65);
}

.call-overlay--stream .call-info {
  align-self: flex-start;
  align-items: flex-start;
  margin: calc(34rpx + env(safe-area-inset-top)) 0 0 32rpx;
  max-width: 58%;
  padding: 16rpx 24rpx;
  border-radius: var(--radius-lg);
  background: rgba(0, 0, 0, 0.4);
}

.call-overlay--video .call-name,
.call-overlay--video .call-state {
  color: inherit;
}

.call-name {
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 44rpx;
  font-weight: 700;
  color: var(--color-text-primary);
}

.call-state {
  font-size: 28rpx;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-secondary);
  margin-top: 12rpx;
}

.call-actions {
  position: absolute;
  bottom: calc(min(10vh, 120rpx) + env(safe-area-inset-bottom));
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  gap: min(10vw, 90rpx);
  z-index: 3;
}

.call-btn {
  width: min(128rpx, 18vw);
  height: min(128rpx, 18vw);
  border-radius: 50%;
  background: var(--color-text-secondary);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
  transition: transform 150ms var(--ease-settle), background-color 180ms var(--ease-settle);
}

.call-btn:active {
  transform: scale(0.95);
}

.call-btn-label {
  font-size: 22rpx;
  color: #FFFFFF;
}

.call-btn-danger {
  background: var(--color-primary-dark);
  box-shadow: var(--shadow-primary);
}

.call-btn-ok {
  background: var(--color-success);
  box-shadow: var(--shadow-md);
}

.call-btn-off {
  background: var(--color-secondary);
  box-shadow: inset 0 0 0 3rpx rgba(255, 255, 255, 0.6);
}

@media (max-height: 460px) {
  .call-audio-face { margin-top: 16rpx; transform: scale(0.75); }
  .call-info { margin-top: 16rpx; }
  .call-actions { bottom: calc(24rpx + env(safe-area-inset-bottom)); }
  .call-btn { width: 106rpx; height: 106rpx; }
}
</style>

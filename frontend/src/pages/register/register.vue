<template>
  <view class="auth-page">
    <view class="auth-header">
      <AuthMark />
      <view class="back-btn" aria-label="返回登录" @click="goLogin">
        <uni-icons type="left" size="36rpx" color="var(--color-nav-icon)" />
      </view>
    </view>

    <!-- 注册表单 -->
    <view class="form-card">
      <view class="form-header">
        <text class="form-title">创建账号</text>
        <text class="form-subtitle">加入 HappyChat，开始你的聊天之旅</text>
      </view>

      <FormInput
        v-model="username"
        icon="person"
        type="text"
        placeholder="用户名 (3-20个字符)"
        margin-bottom="0"
        height="max(96rpx, 44px)"
        icon-size="32rpx"
        font-size="28rpx"
        @blur="onUsernameBlur"
      />

      <!-- 用户名可用性实时提示（失焦时检查） -->
      <view class="username-check" aria-live="polite">
        <text class="username-check-text" :class="usernameCheck.available ? 'username-check-ok' : 'username-check-bad'">{{ usernameCheck.text }}</text>
      </view>

      <FormInput
        v-model="nickname"
        icon="star"
        type="text"
        placeholder="昵称 (选填)"
        margin-bottom="20rpx"
        height="max(96rpx, 44px)"
        icon-size="32rpx"
        font-size="28rpx"
      />

      <FormInput
        v-model="password"
        icon="locked"
        type="password"
        placeholder="密码 (至少6位)"
        margin-bottom="0"
        height="max(96rpx, 44px)"
        icon-size="32rpx"
        font-size="28rpx"
      />

      <!-- 密码强度提示：长度 + 字符种类实时评估 -->
      <view class="pwd-strength">
        <view v-if="password" class="pwd-strength-bars">
          <view class="pwd-bar" :class="{ 'pwd-bar-on pwd-bar-weak': strength >= 1 }"></view>
          <view class="pwd-bar" :class="{ 'pwd-bar-on pwd-bar-mid': strength >= 2 }"></view>
          <view class="pwd-bar" :class="{ 'pwd-bar-on pwd-bar-strong': strength >= 3 }"></view>
        </view>
        <text v-if="password" class="pwd-strength-text" :class="'pwd-text-' + strength">{{ strengthLabel }}</text>
      </view>

      <FormInput
        v-model="confirmPassword"
        icon="locked"
        type="password"
        placeholder="确认密码"
        margin-bottom="0"
        height="max(96rpx, 44px)"
        icon-size="32rpx"
        font-size="28rpx"
        @confirm="handleRegister"
      />

      <!-- 两次密码不一致实时提示 -->
      <view v-if="confirmMismatch" class="pwd-mismatch">
        <text class="pwd-mismatch-text">两次输入的密码不一致</text>
      </view>

      <view class="submit">
        <GradientButton
          block
          shadow="var(--shadow-primary)"
          height="max(96rpx, 44px)"
          letter-spacing="4rpx"
          text="注 册"
          :loading="loading"
          :disabled="loading"
          @click="handleRegister"
        />
      </view>

      <view class="auth-link" @click="goLogin">
        <text class="link-text">已有账号？</text>
        <text class="link-action">返回登录</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useUserStore } from '@/store/user';
import { get } from '@/utils/request';
import AuthMark from '@/components/AuthMark/AuthMark.vue';
import FormInput from '@/components/FormInput/FormInput.vue';
import GradientButton from '@/components/GradientButton/GradientButton.vue';

const userStore = useUserStore();
const username = ref('');
const nickname = ref('');
const password = ref('');
const confirmPassword = ref('');
const loading = ref(false);

// 密码强度：长度与字符种类综合评分（0 无 / 1 弱 / 2 中 / 3 强）
const strength = computed(() => {
  const p = password.value;
  if (!p) return 0;
  let s = 0;
  if (p.length >= 6) s++;
  if (p.length >= 10) s++;
  if (/[a-zA-Z]/.test(p) && /\d/.test(p)) s++;
  if (/[^a-zA-Z0-9]/.test(p)) s++;
  return Math.min(3, s);
});

const strengthLabel = computed(() => ['太短', '弱', '中', '强'][strength.value] || '');

// 用户名可用性检查（失焦触发，查询后端注册名占用）
const usernameCheck = ref({ available: null, text: '' });
const checkUsername = async (v) => {
  const name = (v || '').trim();
  if (!name) {
    usernameCheck.value = { available: null, text: '' };
    return;
  }
  if (name.length < 3 || name.length > 20) {
    usernameCheck.value = { available: false, text: '用户名应为 3-20 个字符' };
    return;
  }
  try {
    const res = await get(`/api/auth/check-username`, { username: name });
    if (res.code === 200) {
      usernameCheck.value = res.data.available
        ? { available: true, text: '√ 该用户名可用' }
        : { available: false, text: res.data.reason || '该用户名不可用' };
    }
  } catch (e) {
    // 检查接口异常不打断注册流程
  }
};

const onUsernameBlur = () => {
  checkUsername(username.value);
};

// 确认密码实时一致性校验：仅当已填写且与首字段不一致时提示
const confirmMismatch = computed(() => {
  return confirmPassword.value.length > 0 && confirmPassword.value !== password.value;
});

const handleRegister = async () => {
  if (!username.value || !password.value) {
    uni.showToast({ title: '请填写用户名和密码', icon: 'none' });
    return;
  }
  if (username.value.length < 3 || username.value.length > 20) {
    uni.showToast({ title: '用户名长度应为3-20个字符', icon: 'none' });
    return;
  }
  if (password.value.length < 6) {
    uni.showToast({ title: '密码长度应不少于6位', icon: 'none' });
    return;
  }
  if (password.value !== confirmPassword.value) {
    uni.showToast({ title: '两次密码输入不一致', icon: 'none' });
    return;
  }

  loading.value = true;
  const result = await userStore.register(username.value, password.value, nickname.value);
  loading.value = false;
  if (result.success) {
    // 记住用户名：注册即登录，之后退出登录回登录页时自动回填
    uni.setStorageSync('lastLoginUsername', username.value.trim());
    uni.showToast({ title: '注册成功', icon: 'success' });
    setTimeout(() => {
      uni.switchTab({ url: '/pages/chat/list' });
    }, 500);
  }
  // 注册失败提示已由请求层统一处理
};

const goLogin = () => {
  // 直接打开注册页（如刷新/分享链接）时页面栈为空，navigateBack 无效，兜底跳登录页
  const pages = getCurrentPages();
  if (pages.length > 1) {
    uni.navigateBack();
  } else {
    uni.reLaunch({ url: '/pages/login/login' });
  }
};
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: max(32rpx, env(safe-area-inset-top)) 40rpx max(32rpx, env(safe-area-inset-bottom));
  line-height: 1.5;
}

.auth-header {
  position: relative;
  width: 100%;
  margin: auto 0 40rpx;
}

.form-card {
  width: 100%;
  padding: 40rpx 36rpx 20rpx;
  background: var(--color-card);
  border: 1rpx solid var(--glass-border);
  border-radius: var(--radius-lg);
  backdrop-filter: var(--blur-md);
  -webkit-backdrop-filter: var(--blur-md);
  box-shadow: var(--shadow-card);
  margin-bottom: auto;
}

.form-header {
  margin-bottom: 32rpx;
  color: var(--color-text-secondary);
  font-size: 26rpx;
}

.form-title {
  display: block;
  font-size: 36rpx;
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: 4rpx;
}

.submit {
  margin-top: 32rpx;
}

.auth-link {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  min-height: 44px;
  margin-top: 12rpx;
  font-size: 28rpx;
  color: var(--color-text-secondary);
}

.link-action {
  color: var(--color-action, var(--color-primary-dark));
  font-weight: 600;
  margin-left: 8rpx;
}

@media (prefers-reduced-motion: no-preference) {
  .form-card {
    animation: form-enter 280ms var(--ease-settle, ease-out);
  }

  @keyframes form-enter {
    from { opacity: 0; transform: translateY(16rpx); }
  }
}

@media (max-width: 360px) {
  .auth-page { padding-inline: 24rpx; }
  .form-card { padding-inline: 24rpx; }
}

@media (max-height: 740px) {
  .auth-page {
    padding-top: max(20rpx, env(safe-area-inset-top));
    padding-bottom: max(20rpx, env(safe-area-inset-bottom));
  }

  .auth-header { margin-bottom: 24rpx; }
  .form-card { padding-block: 24rpx 8rpx; }
  .form-header { margin-bottom: 18rpx; }
  .submit { margin-top: 20rpx; }
  .auth-link { margin-top: 4rpx; }
}

.back-btn {
  position: absolute;
  top: 0;
  left: 0;
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  background: var(--color-card);
}

.back-btn:active { transform: scale(0.96); }

.username-check,
.pwd-strength,
.pwd-mismatch {
  padding: 4rpx 12rpx 0;
  font-size: 24rpx;
  overflow-wrap: anywhere;
}

.username-check,
.pwd-strength {
  min-height: 44rpx;
  margin-bottom: 8rpx;
}

.pwd-strength {
  display: flex;
  align-items: center;
  gap: 16rpx;
  font-weight: 600;
}

.pwd-strength-bars {
  display: flex;
  gap: 8rpx;
  flex: 1;
}

.pwd-bar {
  height: 8rpx;
  flex: 1;
  border-radius: var(--radius-full);
  background: var(--color-toggle-off);
  transition: background-color 180ms;
}

.pwd-bar-on.pwd-bar-weak { background: var(--color-error); }
.pwd-bar-on.pwd-bar-mid { background: var(--color-warning); }
.pwd-bar-on.pwd-bar-strong { background: var(--color-success); }

.username-check-bad,
.pwd-mismatch,
.pwd-text-0,
.pwd-text-1 { color: var(--color-action, var(--color-primary-dark)); }

.username-check-ok,
.pwd-text-2,
.pwd-text-3 { color: var(--color-text-secondary); }

@media (max-height: 740px) {
  .auth-header { padding-left: 44px; }
  .back-btn { top: 50%; transform: translateY(-50%); }
  .back-btn:active { transform: translateY(-50%) scale(0.96); }
}
</style>

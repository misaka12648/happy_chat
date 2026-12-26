<template>
  <transition name="base-modal">
    <view v-if="visible" class="base-modal-mask" :style="{ zIndex }" @click="onMaskClick">
      <view class="base-modal" tabindex="-1" ref="panel" :style="{ width }" role="dialog" aria-modal="true" :aria-label="title || '对话框'" @click.stop>
      <!-- 头部：优先使用 header 插槽，否则渲染 title -->
      <view v-if="hasHeaderSlot || title" class="base-modal-header">
        <slot name="header">
          <text class="base-modal-title">{{ title }}</text>
        </slot>
      </view>

      <!-- 主体：默认插槽，否则渲染 content 文本 -->
      <view class="base-modal-body">
        <slot>
          <text v-if="content" class="base-modal-content">{{ content }}</text>
        </slot>
      </view>

        <!-- 底部：优先使用 footer 插槽，否则渲染标准按钮 -->
        <slot name="footer">
          <view class="base-modal-footer">
            <view
              v-if="showCancel"
              class="base-modal-btn base-modal-btn-cancel"
              tabindex="0" role="button" @keydown.enter.prevent="onCancel"
              @click="onCancel"
            >
              <text class="base-modal-btn-text">{{ cancelText }}</text>
            </view>
            <view
              class="base-modal-btn base-modal-btn-confirm"
              :tabindex="confirmDisabled ? -1 : 0" :aria-disabled="confirmDisabled" role="button" @keydown.enter.prevent="onConfirm"
              @click="onConfirm"
            >
              <text class="base-modal-btn-text base-modal-btn-text-confirm">{{ confirmText }}</text>
            </view>
          </view>
        </slot>
      </view>
    </view>
  </transition>
</template>

<script setup>
import { useSlots, ref, nextTick, watch, onUnmounted } from 'vue';

const props = defineProps({
  // 是否显示（配合 v-model:visible 使用）
  visible: { type: Boolean, default: false },
  // 标题（有 header 插槽时可省略）
  title: { type: String, default: '' },
  // 纯文本内容（有默认插槽时可省略）
  content: { type: String, default: '' },
  // 是否显示取消按钮
  showCancel: { type: Boolean, default: true },
  cancelText: { type: String, default: '取消' },
  confirmText: { type: String, default: '确定' },
  confirmDisabled: { type: Boolean, default: false },
  // 点击遮罩是否关闭
  maskClosable: { type: Boolean, default: true },
  // 弹窗宽度
  width: { type: String, default: '600rpx' },
  zIndex: { type: Number, default: 9999 }
});

const emit = defineEmits(['update:visible', 'confirm', 'cancel']);
const slots = useSlots();
const panel = ref(null);
let trigger;
const hasHeaderSlot = !!slots.header;

const close = () => emit('update:visible', false);

const onMaskClick = () => {
  if (props.maskClosable) {
    emit('cancel');
    close();
  }
};

const onCancel = () => {
  emit('cancel');
  close();
};

// 确认不自动关闭，交由父组件按需校验后再关闭（v-model:visible）
const onConfirm = () => {
  if (!props.confirmDisabled) emit('confirm');
};

// Esc 关闭弹窗（桌面习惯；与遮罩行为一致：maskClosable=false 时 Esc 也不关）
const onKeydown = (e) => {
  // #ifdef H5
  if (e.key === 'Escape' && props.visible && props.maskClosable) {
    emit('cancel');
    close();
  }
  // #endif
};

watch(() => props.visible, (v) => {
  // #ifdef H5
  if (typeof document === 'undefined') return;
  if (v) {
    trigger = document.activeElement;
    document.addEventListener('keydown', onKeydown);
    nextTick(() => {
      const el = panel.value?.$el || panel.value;
      if (props.visible && el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
    });
  } else {
    document.removeEventListener('keydown', onKeydown);
    trigger?.focus?.({ preventScroll: true });
    trigger = null;
  }
  // #endif
});

onUnmounted(() => {
  // #ifdef H5
  if (typeof document !== 'undefined') document.removeEventListener('keydown', onKeydown);
  // #endif
});
</script>

<style scoped>
.base-modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(26, 26, 46, 0.5);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
}

.base-modal {
  background: var(--color-modal);
  border-radius: 32rpx;
  overflow: hidden;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.2);
  display: flex;
  flex-direction: column;
  max-width: min(440px, calc(100% - 32px));
  max-height: 90vh;
  max-height: 90dvh;
  outline: none;
  transform-origin: center 80%;
}

/* 进出场过渡：遮罩淡入淡出，弹窗缩放进出场 */
.base-modal-enter-active {
  transition: opacity 0.25s ease;
}

.base-modal-leave-active {
  transition: opacity 0.2s ease;
  pointer-events: none;
}

.base-modal-enter-from,
.base-modal-leave-to {
  opacity: 0;
}

.base-modal-enter-active .base-modal {
  animation: modalIn .25s var(--ease-settle);
}

.base-modal-leave-active .base-modal {
  animation: modalOut 0.2s ease forwards;
}

@keyframes modalIn {
  from {
    opacity: 0;
    transform: perspective(900px) translateY(24rpx) rotateX(9deg) scale(.96);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes modalOut {
  from {
    opacity: 1;
    transform: scale(1);
  }
  to {
    opacity: 0;
    transform: scale(0.92);
  }
}

.base-modal-header {
  padding: 40rpx 32rpx 24rpx;
  text-align: center;
}

.base-modal-title {
  font-size: 34rpx;
  font-weight: 700;
  color: var(--color-text-primary);
}

.base-modal-body {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  overflow-wrap: anywhere;
  padding: 8rpx 40rpx 24rpx;
}

.base-modal-content {
  display: block;
  font-size: 28rpx;
  color: var(--color-text-secondary);
  line-height: 1.6;
  text-align: center;
}

.base-modal-footer {
  display: flex;
  gap: 24rpx;
  padding: 16rpx 40rpx 40rpx;
}

.base-modal-btn:active { transform: scale(.96); }
.base-modal-btn {
  min-height: 44px;
  transition: transform .22s var(--ease-jelly);
  flex: 1;
  height: 88rpx;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.base-modal-btn-cancel {
  background: var(--color-bg);
}

.base-modal-btn-confirm {
  background: var(--gradient-action);
  box-shadow: 0 8rpx 20rpx rgba(255, 107, 107, 0.25);
}

.base-modal-btn-confirm[aria-disabled="true"] {
  opacity: .5;
  box-shadow: none;
  pointer-events: none;
}

.base-modal-btn-text {
  font-size: 30rpx;
  font-weight: 600;
  color: var(--color-text-primary);
}

.base-modal-btn-text-confirm {
  color: #FFFFFF;
}
</style>

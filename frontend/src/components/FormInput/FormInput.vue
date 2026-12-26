<template>
  <view class="input-group" :style="{ marginBottom }">
    <view class="input-wrapper" :class="{ focused }" :style="{ height }">
      <uni-icons class="input-icon" :type="icon" :size="iconSize" :color="iconColor" />
      <input
        ref="inputRef"
        class="input"
        :style="{ fontSize }"
        :type="inputType"
        :value="modelValue"
        :placeholder="placeholder"
        placeholder-style="color: var(--color-text-secondary)"
        @input="onInput"
        @focus="focused = true"
        @blur="onBlur"
        @confirm="$emit('confirm')"
      />
      <!-- 密码框右侧明文切换：输错时可见，减少盲打挫败 -->
      <view v-if="type === 'password'" class="eye-btn" :aria-label="visible ? '隐藏密码' : '显示密码'" @click="toggleVisible">
        <uni-icons :type="visible ? 'eye-slash' : 'eye'" size="20" color="var(--color-text-secondary)" />
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue';

const props = defineProps({
  modelValue: { type: String, default: '' },
  // uni-icons 图标类型（如 person / locked / star）
  icon: { type: String, default: '' },
  // input 原生类型（text / password ...）
  type: { type: String, default: 'text' },
  placeholder: { type: String, default: '' },
  // 外层间距 / 输入框高度 / 图标字号 / 文本字号（login 与 register 略有差异）
  marginBottom: { type: String, default: '28rpx' },
  height: { type: String, default: '100rpx' },
  iconSize: { type: String, default: '36rpx' },
  fontSize: { type: String, default: '30rpx' },
  iconColor: { type: String, default: 'var(--color-text-secondary)' }
});

const emit = defineEmits(['update:modelValue', 'confirm', 'blur']);
const focused = ref(false);
const visible = ref(false);
const inputRef = ref(null);

const inputType = computed(() => (props.type === 'password' && !visible.value ? 'password' : 'text'));

const onInput = (e) => {
  emit('update:modelValue', e.detail.value);
};

const onBlur = (e) => {
  focused.value = false;
  emit('blur', e);
};

// 切换明文/密文：type 变化会让原生 input 失焦，切完把焦点与光标放回末尾
const toggleVisible = () => {
  visible.value = !visible.value;
  nextTick(() => {
    // #ifdef H5
    const root = inputRef.value && inputRef.value.$el ? inputRef.value.$el : inputRef.value;
    const input = root && (root.tagName === 'INPUT' ? root : root.querySelector('input'));
    if (!input) return;
    input.focus();
    const len = String(input.value || '').length;
    try { input.setSelectionRange(len, len); } catch (e) { /* 部分类型不支持 */ }
    // #endif
  });
};
</script>

<style scoped>
.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 0 24rpx;
  background: var(--color-input-bg);
  border-radius: var(--radius-md);
  border: 2rpx solid var(--color-border);
  transition: background-color 180ms, border-color 180ms;
}

.input-wrapper.focused {
  background: var(--color-card-solid);
  border-color: var(--color-action, var(--color-primary-dark));
}

/* 仅在聚焦时扫过描边，输入区保持可点击。 */
@media (prefers-reduced-motion: no-preference) {
  @supports (mask-composite: exclude) or (-webkit-mask-composite: xor) {
    .focused::after {
      content: '';
      position: absolute;
      inset: -2rpx;
      padding: 2rpx;
      border-radius: inherit;
      pointer-events: none;
      background: linear-gradient(110deg, transparent 36%, var(--color-secondary), var(--color-primary-light), transparent 64%) 100% 0 / 300% 100%;
      -webkit-mask: linear-gradient(black 0 0) content-box, linear-gradient(black 0 0);
      -webkit-mask-composite: xor;
      mask: linear-gradient(black 0 0) content-box, linear-gradient(black 0 0);
      mask-composite: exclude;
      animation: focus-sweep 620ms var(--ease-settle, ease-out);
    }

    @keyframes focus-sweep {
      from { background-position: 100% 0; }
      to { background-position: 0 0; }
    }
  }
}

.input-icon {
  flex: none;
  margin-right: 16rpx;
}

.input {
  flex: 1;
  min-width: 0;
  height: 100%;
  line-height: 1.5;
  color: var(--color-text-primary);
}

.eye-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 44px;
  height: 100%;
  margin-right: -16rpx;
}

.eye-btn:active {
  opacity: 0.6;
}
</style>

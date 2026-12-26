<template>
  <view class="search-bar-outer">
    <view class="search-bar-inner">
      <view class="search-input-wrapper" :style="{ height: inputHeight }">
        <uni-icons class="search-icon" type="search" size="28rpx" color="var(--color-icon-muted)" />
        <input
          class="search-input"
          type="text"
          :value="modelValue"
          :placeholder="placeholder"
          placeholder-class="search-placeholder"
          @input="onInput"
          @confirm="onSearch"
          @keydown.esc="$emit('update:modelValue', '')"
        />
        <view v-if="modelValue" class="search-clear" role="button" tabindex="0" aria-label="清除搜索"
          @mousedown.prevent @click="$emit('update:modelValue', '')" @keydown.enter="$emit('update:modelValue', '')">
          <uni-icons type="clear" size="18" color="var(--color-icon-muted)" />
        </view>
      </view>
      <view
        v-if="showButton"
        class="search-btn"
        :style="{ height: inputHeight }"
        @click="onSearch"
      >
        <text class="search-btn-text">{{ buttonText }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  // 是否展示右侧搜索按钮（contacts 用）
  showButton: { type: Boolean, default: false },
  buttonText: { type: String, default: '搜索' },
  // 输入框高度（list 76rpx / contacts 80rpx）
  inputHeight: { type: String, default: '76rpx' }
});

const emit = defineEmits(['update:modelValue', 'search']);

const onInput = (e) => {
  emit('update:modelValue', e.detail.value);
};

const onSearch = () => {
  emit('search', props.modelValue);
};
</script>

<style scoped>
.search-bar-outer {
  padding: 16rpx 24rpx;
  background: var(--color-bg);
  position: sticky;
  top: 0;
  z-index: 10;
}

.search-bar-inner {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.search-input-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: 44px;
  background: var(--color-card-solid);
  border-radius: 999rpx;
  padding: 0 24rpx;
  box-shadow: inset 0 0 0 1px var(--color-border);
  transition: box-shadow .2s ease;
}
.search-input-wrapper:focus-within {
  box-shadow: inset 0 0 0 1px var(--color-primary), 0 0 0 5rpx var(--color-ring);
}
.search-clear {
  display: grid;
  place-items: center;
  width: 44px;
  height: 100%;
  margin-right: -20rpx;
  animation: jelly .2s var(--ease-settle);
}

.search-icon {
  margin-right: 16rpx;
}

.search-input {
  min-width: 0;
  flex: 1;
  height: 100%;
  font-size: 28rpx;
  color: var(--color-text-primary);
}

.search-placeholder {
  color: var(--color-text-tertiary);
}

.search-btn {
  min-height: 44px;
  transition: transform .22s var(--ease-jelly);
  padding: 0 32rpx;
  background: var(--gradient-action);
  border-radius: 999rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 16rpx rgba(255, 107, 107, 0.2);
}

.search-btn:active {
  transform: scale(0.95);
}

.search-btn-text {
  font-size: 28rpx;
  font-weight: 600;
  color: #FFFFFF;
}
</style>

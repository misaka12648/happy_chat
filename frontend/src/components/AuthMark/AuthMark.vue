<template>
  <view class="auth-mark">
    <view class="bubbles" aria-hidden="true">
      <view class="bubble warm"><view class="dots" /></view>
      <view class="bubble cool" />
    </view>
    <view class="wordmark">
      <text class="name">HappyChat</text>
      <text class="tagline">与好友分享每一刻</text>
    </view>
  </view>
</template>

<style scoped>
.auth-mark,
.wordmark {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
}

.auth-mark {
  gap: 16rpx;
  line-height: 1.4;
}

.name {
  font-size: 40rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
  color: var(--color-text-primary);
}

.tagline {
  font-size: 26rpx;
  color: var(--color-text-secondary);
}

.bubbles {
  position: relative;
  flex: none;
  width: 160rpx;
  height: 128rpx;
}

.bubble {
  position: absolute;
  width: 65%;
  height: 68%;
  border-radius: 50%;
}

.bubble::after {
  content: '';
  position: absolute;
  bottom: -5%;
  width: 28%;
  height: 32%;
  background: inherit;
  border-radius: 0 0 85% 12%;
}

.warm {
  top: 4%;
  left: 2%;
  z-index: 1;
  background: var(--gradient-warm);
}

.warm::after {
  left: 9%;
  transform: skewX(-14deg);
}

.cool {
  right: 2%;
  bottom: 9%;
  background: var(--gradient-cool);
}

.cool::after {
  right: 9%;
  transform: scaleX(-1) skewX(-14deg);
}

.dots {
  position: absolute;
  top: 44%;
  left: 29%;
  width: 10%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--color-card);
  box-shadow: 18rpx 0 var(--color-card), 36rpx 0 var(--color-card);
}

/* 两个气泡靠拢时，中间的弧面拉宽，回弹后保留交叠。 */
.bubbles::before {
  content: '';
  position: absolute;
  inset: 34% 21%;
  border-radius: 50%;
  background: var(--gradient-primary);
  transform: rotate(24deg) scale(0);
}

@media (prefers-reduced-motion: no-preference) {
  .warm {
    animation: warm-merge 760ms var(--ease-jelly, ease-out);
  }

  .cool {
    animation: cool-merge 760ms var(--ease-jelly, ease-out);
  }

  .bubbles::before {
    animation: liquid-bridge 760ms var(--ease-settle, ease-out);
  }

  @keyframes warm-merge {
    0% { transform: translate(-23%, -9%) scale(0.84); }
    48% { transform: translate(13%, 8%) scale(1.08, 0.94); }
    100% { transform: none; }
  }

  @keyframes cool-merge {
    0% { transform: translate(23%, 9%) scale(0.84); }
    48% { transform: translate(-13%, -8%) scale(1.08, 0.94); }
    100% { transform: none; }
  }

  @keyframes liquid-bridge {
    0%, 100% { transform: rotate(24deg) scale(0); }
    22% { transform: rotate(24deg) scale(1.1, 0.58); }
    48% { transform: rotate(24deg) scale(1.2, 1.55); }
    78% { transform: rotate(24deg) scale(1, 0.85); }
  }
}

@media (max-height: 740px) {
  .auth-mark {
    flex-direction: row;
    justify-content: center;
  }

  .wordmark { align-items: flex-start; }
  .bubbles { width: 100rpx; height: 80rpx; }
  .dots { box-shadow: 11rpx 0 var(--color-card), 22rpx 0 var(--color-card); }
  .tagline { display: none; }
}
</style>

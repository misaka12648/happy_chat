<template>
  <view class="auth-page">
    <view class="auth-header">
      <AuthMark />
    </view>

    <!-- 登录表单 -->
    <view class="form-card">
      <view class="form-header">
        <text class="form-title">欢迎回来</text>
        <text class="form-subtitle">登录你的账号</text>
      </view>

      <FormInput
        v-model="username"
        icon="person"
        type="text"
        placeholder="用户名"
        @confirm="handleLogin"
      />

      <FormInput
        v-model="password"
        icon="locked"
        type="password"
        placeholder="密码"
        @confirm="handleLogin"
      />

      <view class="submit">
        <GradientButton
          block
          shadow="var(--shadow-primary)"
          height="max(100rpx, 44px)"
          letter-spacing="4rpx"
          text="登 录"
          :loading="loading"
          :disabled="loading"
          @click="handleLogin"
        />
      </view>

      <view class="auth-link" @click="goRegister">
        <text class="link-text">还没有账号？</text>
        <text class="link-action">立即注册</text>
      </view>
    </view>

    <view class="footer">
      <text class="footer-text">HappyChat © 2024</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useUserStore } from '@/store/user';
import AuthMark from '@/components/AuthMark/AuthMark.vue';
import FormInput from '@/components/FormInput/FormInput.vue';
import GradientButton from '@/components/GradientButton/GradientButton.vue';

const userStore = useUserStore();
const username = ref('');
const password = ref('');
const loading = ref(false);

// 记住上次登录的用户名（仅记住用户名，不含密码）
const REMEMBER_KEY = 'lastLoginUsername';
onMounted(() => {
  username.value = uni.getStorageSync(REMEMBER_KEY) || '';
});

const handleLogin = async () => {
  if (!username.value || !password.value) {
    uni.showToast({ title: '请填写用户名和密码', icon: 'none' });
    return;
  }
  loading.value = true;
  const result = await userStore.login(username.value, password.value);
  loading.value = false;
  if (result.success) {
    uni.setStorageSync(REMEMBER_KEY, username.value.trim());
    uni.showToast({ title: '登录成功', icon: 'success' });
    setTimeout(() => {
      uni.switchTab({ url: '/pages/chat/list' });
    }, 500);
  }
  // 登录失败提示（如”用户名或密码错误”）已由请求层统一处理
};

const goRegister = () => {
  uni.navigateTo({ url: '/pages/register/register' });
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

.footer {
  padding-top: 24rpx;
  font-size: 24rpx;
  color: var(--color-text-secondary);
}
</style>

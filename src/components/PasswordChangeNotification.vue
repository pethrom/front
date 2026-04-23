<template>
  <div v-if="showNotification" class="password-change-notification">
    <el-alert
      :title="notificationTitle"
      :description="notificationDescription"
      type="warning"
      show-icon
      :closable="true"
      @close="closeNotification"
    />
  </div>
</template>

<script>
import { ref, onMounted, computed } from 'vue'
import { getTokenData } from '@/utils/auth'

export default {
  name: 'PasswordChangeNotification',
  setup() {
    const showNotification = ref(false)
    const changeReason = ref('')
    
    const checkPasswordChangeRequired = () => {
      const required = localStorage.getItem('passwordChangeRequired') === 'true'
      changeReason.value = localStorage.getItem('passwordChangeReason') || 'ADMIN_RESET'
      showNotification.value = required
    }
    
    const notificationTitle = computed(() => {
      return '请及时修改您的密码'
    })
    
    const notificationDescription = computed(() => {
      if (changeReason.value === 'PASSWORD_EXPIRED') {
        return '您的密码已过期，建议您尽快修改密码以确保账户安全。'
      } else {
        return '您的密码已被管理员重置，建议您尽快修改密码以确保账户安全。'
      }
    })
    
    const closeNotification = () => {
      showNotification.value = false
      // 注意：这里只是隐藏通知，不会清除localStorage中的标记
      // 如果需要临时隐藏，可以设置一个临时标记和时间戳
      localStorage.setItem('passwordChangeNotificationDismissed', Date.now().toString())
    }
    
    // 监听localStorage变化
    window.addEventListener('storage', checkPasswordChangeRequired)
    
    // 组件挂载时检查
    onMounted(() => {
      // 检查是否之前已关闭过通知
      const dismissedTime = localStorage.getItem('passwordChangeNotificationDismissed')
      const currentTime = Date.now()
      
      // 如果之前关闭过，且时间不超过4小时，则不显示
      if (dismissedTime && (currentTime - parseInt(dismissedTime)) < 4 * 60 * 60 * 1000) {
        showNotification.value = false
        return
      }
      
      checkPasswordChangeRequired()
      
      // 也检查token数据
      const tokenData = getTokenData()
      if (tokenData && tokenData.forcePasswordChange) {
        showNotification.value = true
        if (tokenData.passwordExpired) {
          changeReason.value = 'PASSWORD_EXPIRED'
        } else {
          changeReason.value = 'ADMIN_RESET'
        }
      }
    })
    
    return {
      showNotification,
      notificationTitle,
      notificationDescription,
      closeNotification
    }
  }
}
</script>

<style scoped>
.password-change-notification {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 9999;
}
</style> 
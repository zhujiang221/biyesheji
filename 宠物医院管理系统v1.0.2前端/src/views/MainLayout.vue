<template>
  <div class="layout">
    <!-- Top Bar -->
    <div class="top-bar">
      <div class="logo">
        <button class="menu-toggle" @click="toggleMobileMenu" v-if="isMobile">
          <span class="hamburger" :class="{ active: mobileMenuOpen }">
            <span></span>
            <span></span>
            <span></span>
          </span>
        </button>
        <img src="/imgs/catFace.png" alt="logo" />
        <span class="title">宠物医院管理系统</span>
      </div>
      <div class="user-info">
        <span class="greeting">你好！</span>
        <span class="username">{{ userInfo.name || '用户' }}</span>
        <el-dropdown @command="handleCommand" trigger="click">
          <span class="dropdown-trigger">
            ▼
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">修改个人信息</el-dropdown-item>
              <el-dropdown-item command="logout" divided>退出</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <div class="main-area">
      <!-- Mobile Menu Overlay -->
      <div 
        v-if="isMobile && mobileMenuOpen" 
        class="mobile-menu-overlay" 
        @click="closeMobileMenu"
      ></div>
      
      <!-- Left Menu -->
      <div class="left-menu" :class="{ 'mobile-open': mobileMenuOpen }">
        <div
          v-for="group in menuGroups"
          :key="group.title"
          class="menu-group"
        >
          <div
            class="menu-title"
            :class="{ active: expandedGroup === group.title }"
            @click="toggleGroup(group.title)"
          >
            <span>{{ group.title }}</span>
            <span class="arrow">{{ expandedGroup === group.title ? '▼' : '▶' }}</span>
          </div>
          <ul v-show="expandedGroup === group.title" class="menu-list">
            <li
              v-for="item in group.items"
              :key="item.path"
              :class="{ selected: currentPath === item.path }"
              @click="navigate(item.path)"
            >
              {{ item.label }}
            </li>
          </ul>
        </div>
      </div>

      <!-- Main Content -->
      <div class="content-area">
        <router-view />
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p>宠物医院管理系统 © 2025</p>
    </div>

    <!-- Profile Edit Dialog -->
    <el-dialog
      v-model="showProfileDialog"
      title="修改个人信息"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="profileFormRef"
        :model="profileForm"
        :rules="profileRules"
        label-width="80px"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="profileForm.username" disabled />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="profileForm.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="电话" prop="phone">
          <el-input v-model="profileForm.phone" placeholder="请输入11位手机号码" maxlength="11" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="profileForm.email" type="email" placeholder="请输入邮箱地址" />
        </el-form-item>
        <el-form-item label="地址" prop="address">
          <el-input v-model="profileForm.address" placeholder="请输入地址" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="showChangePasswordDialog">修改密码</el-button>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showProfileDialog = false">取消</el-button>
          <el-button type="primary" @click="submitProfile" :loading="profileSaving">
            保存
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- Change Password Dialog -->
    <el-dialog
      v-model="showPasswordModal"
      title="修改密码"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="passwordFormRef"
        :model="passwordForm"
        :rules="passwordRules"
        label-width="100px"
      >
        <el-form-item label="旧密码" prop="oldPassword">
          <el-input
            v-model="passwordForm.oldPassword"
            type="password"
            placeholder="请输入旧密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="passwordForm.newPassword"
            type="password"
            placeholder="请输入新密码(至少6位)"
            show-password
          />
        </el-form-item>
        <el-form-item label="确认新密码" prop="confirmPassword">
          <el-input
            v-model="passwordForm.confirmPassword"
            type="password"
            placeholder="请再次输入新密码"
            show-password
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showPasswordModal = false">取消</el-button>
          <el-button type="primary" @click="submitChangePassword" :loading="passwordSaving">
            保存
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch, onUnmounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import type { FormInstance, FormRules } from 'element-plus';
import http from '../api/http';
import { getUserInfo, clearUserInfo, saveUserInfo, type UserInfo, ROLE_ADMIN, ROLE_DOCTOR, ROLE_USER, roleToString } from '../utils/user';
import { getCurrentUserInfo } from '../api/user';
import { showMessage, showConfirm } from '../utils/message';

const router = useRouter();
const route = useRoute();

// 移动端检测
const isMobile = ref(false);
const mobileMenuOpen = ref(false);

function checkMobile() {
  isMobile.value = window.innerWidth < 768;
}

function toggleMobileMenu() {
  mobileMenuOpen.value = !mobileMenuOpen.value;
}

function closeMobileMenu() {
  mobileMenuOpen.value = false;
}

interface MenuItem {
  label: string;
  path: string;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
  role: string;
}

const userInfo = reactive<UserInfo>({
  id: '',
  username: '',
  name: '',
  role: ROLE_USER // 1=管理员, 2=医生, 3=用户
});

const expandedGroup = ref('');
const showPasswordModal = ref(false);
const showProfileDialog = ref(false);
const profileSaving = ref(false);
const passwordSaving = ref(false);

const profileFormRef = ref<FormInstance>();
const passwordFormRef = ref<FormInstance>();

const profileForm = reactive({
  id: '',
  username: '',
  name: '',
  phone: '',
  email: '',
  address: ''
});

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
});

// 个人信息表单验证规则
const profileRules: FormRules = {
  name: [
    { required: true, message: '请输入姓名', trigger: 'blur' }
  ],
  phone: [
    { required: true, message: '请输入电话号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '电话号格式不正确，请输入11位手机号码', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
  ]
};

// 密码表单验证规则
const validateConfirmPassword = (rule: any, value: any, callback: any) => {
  if (value !== passwordForm.newPassword) {
    callback(new Error('两次输入的新密码不一致'));
  } else {
    callback();
  }
};

const passwordRules: FormRules = {
  oldPassword: [
    { required: true, message: '请输入旧密码', trigger: 'blur' }
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '新密码长度不能小于6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' }
  ]
};

// Define all menus for different roles（按需求重新分配）
// role字段保持字符串格式用于菜单分组匹配
const allMenuGroups: MenuGroup[] = [
  // ================== 普通用户 ==================
  {
    title: '宠物管理',
    role: 'user', // 对应数字3
    items: [
      { label: '宠物列表', path: '/user/pets' },
      { label: '宠物健康史', path: '/user/diagnosis' }
    ]
  },
  {
    title: '预约管理',
    role: 'user',
    items: [
      { label: '预约列表', path: '/user/apply' },
      { label: '医生时间', path: '/user/free-time' }
    ]
  },
  {
    title: '日常健康',
    role: 'user',
    items: [
      { label: '健康指南', path: '/user/notices' },
      { label: '健康监测', path: '/user/assess' },
      { label: '健康标准', path: '/user/standards' }
    ]
  },
  {
    title: '宠物档案',
    role: 'user',
    items: [
      { label: '日志图表', path: '/user/tj-daily' },
      { label: '宠物日志', path: '/user/pet-daily' }
    ]
  },
  // ================== 医生 ==================
  {
    title: '宠物管理',
    role: 'doctor',
    items: [
      { label: '宠物健康史', path: '/doctor/diagnosis' }
    ]
  },
  {
    title: '预约管理',
    role: 'doctor',
    items: [
      { label: '预约列表', path: '/doctor/apply' },
      { label: '医生时间', path: '/doctor/free-time' }
    ]
  },
  {
    title: '宠物档案',
    role: 'doctor',
    items: [
      { label: '宠物日志', path: '/doctor/pet-daily' },
      { label: '日志图表', path: '/doctor/tj-daily' }
    ]
  },
  { title: '医院管理',
    role: 'doctor',
    items: [
      { label: '预约统计', path: '/doctor/tj-apply' },
      { label: '发布指南', path: '/doctor/notices' },
      { label: '标准制定', path: '/doctor/standards' }
    ]
  },
  {
    title: '药品管理',
    role: 'doctor',
    items: [
      { label: '药品列表', path: '/doctor/medicine' },
      { label: '开药记录', path: '/doctor/medicine-record' }
    ]
  },
  // ================== 管理员 ==================
  {
    title: '用户设置',
    role: 'admin',
    items: [
      { label: '用户管理', path: '/admin/users' }
    ]
  },
  {
    title: '宠物管理',
    role: 'admin',
    items: [
      { label: '宠物列表', path: '/user/pets' },
      { label: '宠物健康史', path: '/user/diagnosis' }
    ]
  },
  {
    title: '预约管理',
    role: 'admin',
    items: [
      { label: '预约列表', path: '/user/apply' },
      { label: '医生时间', path: '/user/free-time' }
    ]
  },
  {
    title: '日常健康',
    role: 'admin',
    items: [
      { label: '健康指南', path: '/user/notices' },
      { label: '健康监测', path: '/user/assess' },
      { label: '健康标准', path: '/user/standards' }
    ]
  },
  {
    title: '宠物档案',
    role: 'admin',
    items: [
      { label: '宠物日志', path: '/user/pet-daily' },
      { label: '预约统计', path: '/user/tj-apply' },
      { label: '日志图表', path: '/user/tj-daily' }
    ]
  },
  {
    title: '医院管理',
    role: 'admin',
    items: [
      { label: '预约统计', path: '/doctor/tj-apply' },
      { label: '发布指南', path: '/doctor/notices' },
      { label: '标准制定', path: '/doctor/standards' },
      { label: '宠物日志', path: '/doctor/pet-daily' }
    ]
  },
  {
    title: '药品管理',
    role: 'admin',
    items: [
      { label: '药品列表', path: '/doctor/medicine' },
      { label: '开药记录', path: '/doctor/medicine-record' }
    ]
  }
];

// Filter menus based on user role
const menuGroups = computed(() => {
  const role = userInfo.role || ROLE_USER;
  
  // 将数字角色转换为字符串用于菜单匹配
  let roleStr = 'user';
  if (role === ROLE_ADMIN) {
    roleStr = 'admin';
  } else if (role === ROLE_DOCTOR) {
    roleStr = 'doctor';
  }
  
  // 只显示对应角色的菜单
  return allMenuGroups.filter(g => g.role === roleStr);
});

const currentPath = computed(() => route.path);

function toggleGroup(title: string) {
  expandedGroup.value = expandedGroup.value === title ? '' : title;
}

function navigate(path: string) {
  router.push(path);
  // 移动端导航后关闭菜单
  if (isMobile.value) {
    closeMobileMenu();
  }
}

// 处理下拉菜单命令
function handleCommand(command: string) {
  if (command === 'profile') {
    showProfileDialog.value = true;
    loadProfileData();
  } else if (command === 'logout') {
    handleLogout();
  }
}

// 加载个人信息数据
async function loadProfileData() {
  try {
    const resp = await http.get('/user/getCurrentUser');
    const data = resp.data;
    
    // 处理响应数据格式
    let userData = data;
    if (data && data.data) {
      userData = data.data;
    } else if (data && (data.result === 'success' || data.status === 'SUCCESS')) {
      userData = data;
    }
    
    if (userData) {
      // 更新个人信息表单
      profileForm.id = String(userData.id || '');
      profileForm.username = userData.username || '';
      profileForm.name = userData.name || '';
      profileForm.phone = userData.phone || '';
      profileForm.email = userData.email || '';
      profileForm.address = userData.address || '';
      
      // 同时更新顶部显示的用户信息（确保显示最新）
      const roleId = userData.roleId || userData.role || userInfo.role || ROLE_USER;
      const role = Number(roleId) || ROLE_USER;
      
      if (userData.name) {
        userInfo.name = userData.name;
      }
      if (userData.username) {
        userInfo.username = userData.username;
      }
    }
  } catch (e) {
    console.error('获取用户信息失败:', e);
    showMessage('获取用户信息失败', 'error');
  }
}

// 提交个人信息
async function submitProfile() {
  if (!profileFormRef.value) return;
  
  await profileFormRef.value.validate(async (valid) => {
    if (valid) {
      profileSaving.value = true;
      try {
        const resp = await http.post('/user/updateUser', {
          id: profileForm.id,
          name: profileForm.name.trim(),
          phone: profileForm.phone.trim(),
          email: profileForm.email.trim(),
          address: profileForm.address.trim()
        });
        
        if (resp.data === 'SUCCESS' || resp.data?.status === 'SUCCESS') {
          showMessage('保存成功', 'success');
          // 强制从API重新获取最新的用户信息
          await refreshUserInfo();
          showProfileDialog.value = false;
        } else {
          showMessage('保存失败', 'error');
        }
      } catch (e) {
        console.error('保存失败:', e);
        showMessage('操作失败', 'error');
      } finally {
        profileSaving.value = false;
      }
    }
  });
}

// 强制从API刷新用户信息
async function refreshUserInfo() {
  try {
    const resp = await http.get('/user/getCurrentUser');
    const data = resp.data;
    
    // 处理响应数据格式
    let userData = data;
    if (data && data.data) {
      userData = data.data;
    } else if (data && (data.result === 'success' || data.status === 'SUCCESS')) {
      userData = data;
    }
    
    if (userData) {
      // 更新顶部显示的用户信息
      const roleId = userData.roleId || userData.role || ROLE_USER;
      const role = Number(roleId) || ROLE_USER;
      
      Object.assign(userInfo, {
        id: String(userData.id || ''),
        username: userData.username || '',
        name: userData.name || '',
        phone: userData.phone || '',
        role: role
      });
      
      // 更新sessionStorage
      saveUserInfo(userInfo);
      
      // 更新个人信息表单（如果弹窗还打开着）
      profileForm.id = String(userData.id || '');
      profileForm.username = userData.username || '';
      profileForm.name = userData.name || '';
      profileForm.phone = userData.phone || '';
      profileForm.email = userData.email || '';
      profileForm.address = userData.address || '';
    }
  } catch (e) {
    console.error('刷新用户信息失败:', e);
  }
}

// 显示修改密码弹窗
function showChangePasswordDialog() {
  showProfileDialog.value = false;
  passwordForm.oldPassword = '';
  passwordForm.newPassword = '';
  passwordForm.confirmPassword = '';
  showPasswordModal.value = true;
}

async function submitChangePassword() {
  if (!passwordFormRef.value) return;
  
  await passwordFormRef.value.validate(async (valid) => {
    if (valid) {
      passwordSaving.value = true;
      try {
        // First check old password
        const checkResp = await http.post('/user/checkUserPassword', {
          password: passwordForm.oldPassword
        });
        
        if (checkResp.data !== true && checkResp.data !== 'true') {
          showMessage('旧密码不正确', 'error');
          passwordSaving.value = false;
          return;
        }

        // Update password
        const resp = await http.post('/user/updatePassword', {
          password: passwordForm.newPassword
        });
        
        if (resp.data === 'SUCCESS' || resp.data?.status === 'SUCCESS') {
          showMessage('密码修改成功，请重新登录', 'success');
          showPasswordModal.value = false;
          clearUserInfo();
          router.push('/');
        } else {
          showMessage('修改失败', 'error');
        }
      } catch (e) {
        console.error('修改密码失败:', e);
        showMessage('系统错误', 'error');
      } finally {
        passwordSaving.value = false;
      }
    }
  });
}

async function handleLogout() {
  const confirmed = await showConfirm('确认退出吗？');
  if (confirmed) {
    try {
      await http.get('/logout');
    } catch (e) {
      // Ignore logout errors
    }
    // 清除用户信息
    clearUserInfo();
    router.push('/');
  }
}

async function loadUserInfo() {
  // 先从sessionStorage读取
  const savedUserInfo = getUserInfo();
  if (savedUserInfo) {
    // 确保role是数字类型
    const role = Number(savedUserInfo.role) || ROLE_USER;
    Object.assign(userInfo, {
      ...savedUserInfo,
      role: role
    });
    console.log('MainLayout - 从sessionStorage加载用户信息:', userInfo);
    console.log('MainLayout - 角色值:', role, '类型:', typeof role);
  } else {
    // 如果sessionStorage中没有，从API获取
    const apiUserInfo = await getCurrentUserInfo();
    if (apiUserInfo) {
      // 确保role是数字类型
      const role = Number(apiUserInfo.role) || ROLE_USER;
      Object.assign(userInfo, {
        ...apiUserInfo,
        role: role
      });
      // 重新保存到sessionStorage，确保格式正确
      saveUserInfo(userInfo);
      console.log('MainLayout - 从API加载用户信息:', userInfo);
      console.log('MainLayout - 角色值:', role, '类型:', typeof role);
    } else {
      // 如果API也获取不到，根据路径推断（作为fallback）
      if (route.path.startsWith('/admin')) {
        userInfo.role = ROLE_ADMIN;
      } else if (route.path.startsWith('/doctor')) {
        userInfo.role = ROLE_DOCTOR;
      } else {
        userInfo.role = ROLE_USER;
      }
      console.log('MainLayout - 使用路径推断角色:', userInfo.role);
    }
  }
  
  // 默认展开第一个菜单组
  if (menuGroups.value.length > 0) {
    expandedGroup.value = menuGroups.value[0].title;
  }
}

onMounted(() => {
  loadUserInfo();
  checkMobile();
  window.addEventListener('resize', checkMobile);
});

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile);
});

// 监听路由变化，确保角色正确，并自动展开对应的菜单组
watch(() => route.path, (newPath) => {
  // 如果路径和当前角色不匹配，重新加载用户信息
  const pathRole = newPath.startsWith('/admin') ? ROLE_ADMIN 
    : newPath.startsWith('/doctor') ? ROLE_DOCTOR 
    : ROLE_USER;
  
  if (userInfo.role !== pathRole && pathRole !== ROLE_USER) {
    // 可能是角色切换，重新加载用户信息
    loadUserInfo();
  }
  
  // 自动展开包含当前路径的菜单组
  for (const group of menuGroups.value) {
    for (const item of group.items) {
      if (item.path === newPath) {
        expandedGroup.value = group.title;
        return;
      }
    }
  }
}, { immediate: true });
</script>

<style scoped>
.layout {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f5f5f5;
}

.top-bar {
  height: 51px;
  background-color: #2b2b2b;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  flex-shrink: 0;
  position: relative;
  z-index: 100;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
}

.menu-toggle {
  background: none;
  border: none;
  padding: 5px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 10px;
}

.hamburger {
  width: 24px;
  height: 18px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  cursor: pointer;
}

.hamburger span {
  display: block;
  height: 2px;
  width: 100%;
  background-color: #72C1BB;
  border-radius: 2px;
  transition: all 0.3s ease;
}

.hamburger.active span:nth-child(1) {
  transform: rotate(45deg) translate(8px, 8px);
}

.hamburger.active span:nth-child(2) {
  opacity: 0;
}

.hamburger.active span:nth-child(3) {
  transform: rotate(-45deg) translate(7px, -7px);
}

.logo img {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
}

.logo .title {
  color: #72C1BB;
  font-size: 18px;
  font-weight: bold;
  white-space: nowrap;
}

.user-info {
  color: white;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.user-info .greeting {
  display: none;
}

.user-info .username {
  color: #72C1BB;
  margin: 0 5px;
}

.dropdown-trigger {
  color: #72C1BB;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  padding: 5px;
  margin-left: 5px;
  transition: color 0.3s;
}

.dropdown-trigger:hover {
  color: #5aa9a3;
}

/* 移动端样式 */
@media (max-width: 767px) {
  .top-bar {
    padding: 0 10px;
  }
  
  .logo .title {
    font-size: 14px;
  }
  
  .logo img {
    width: 32px;
    height: 32px;
  }
  
  .user-info {
    font-size: 12px;
  }
  
  .user-info .greeting {
    display: inline;
  }
  
  .dropdown-trigger {
    font-size: 16px;
  }
}

.main-area {
  flex: 1;
  display: flex;
  overflow: hidden;
  position: relative;
}

.mobile-menu-overlay {
  position: fixed;
  top: 51px;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 998;
}

.left-menu {
  width: 180px;
  background-color: #72C1BB;
  overflow-y: auto;
  flex-shrink: 0;
  transition: transform 0.3s ease;
}

/* 移动端菜单样式 */
@media (max-width: 767px) {
  .left-menu {
    position: fixed;
    top: 51px;
    left: 0;
    bottom: 0;
    width: 250px;
    z-index: 999;
    transform: translateX(-100%);
    box-shadow: 2px 0 10px rgba(0, 0, 0, 0.2);
  }
  
  .left-menu.mobile-open {
    transform: translateX(0);
  }
  
  .content-area {
    width: 100%;
  }
}

.menu-group {
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}

.menu-title {
  padding: 12px 15px;
  color: white;
  font-weight: bold;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: background-color 0.2s;
}

.menu-title:hover {
  background-color: rgba(0, 0, 0, 0.1);
}

.menu-title.active {
  background-color: rgba(0, 0, 0, 0.15);
}

.arrow {
  font-size: 10px;
}

.menu-list {
  list-style: none;
  margin: 0;
  padding: 0;
  background-color: rgba(0, 0, 0, 0.05);
}

.menu-list li {
  padding: 10px 15px 10px 25px;
  color: white;
  cursor: pointer;
  transition: background-color 0.2s;
  font-size: 14px;
}

.menu-list li:hover {
  background-color: rgba(0, 0, 0, 0.1);
}

.menu-list li.selected {
  background-color: rgba(0, 0, 0, 0.2);
  border-left: 3px solid white;
}

.content-area {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  background-color: white;
  transition: margin-left 0.3s ease;
}

/* 移动端内容区域样式 */
@media (max-width: 767px) {
  .content-area {
    padding: 10px;
    width: 100%;
    margin-left: 0;
  }
}

.footer {
  height: 40px;
  background-color: #2b2b2b;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.footer p {
  color: #72C1BB;
  font-size: 12px;
  margin: 0;
}

/* Element Plus Dialog 样式覆盖 */
:deep(.el-dialog) {
  border-radius: 8px;
}

:deep(.el-dialog__header) {
  padding: 20px 20px 10px;
  border-bottom: 1px solid #ebeef5;
}

:deep(.el-dialog__body) {
  padding: 20px;
}

:deep(.el-dialog__footer) {
  padding: 10px 20px 20px;
  border-top: 1px solid #ebeef5;
}

/* 移动端弹窗样式 */
@media (max-width: 767px) {
  :deep(.el-dialog) {
    width: 90vw !important;
    margin: 5vh auto;
  }
  
  :deep(.el-form-item__label) {
    font-size: 14px;
  }
  
  :deep(.el-input) {
    font-size: 14px;
  }
}
</style>

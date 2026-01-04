import { createRouter, createWebHistory } from 'vue-router';
import type { RouteRecordRaw } from 'vue-router';
import { getUserInfo, ROLE_ADMIN, ROLE_DOCTOR, ROLE_USER, roleToString } from '../utils/user';

// Static import components
import LoginPage from '../views/LoginPage.vue';
import RegisterPage from '../views/RegisterPage.vue';
import ForgetPasswordPage from '../views/ForgetPasswordPage.vue';
import MainLayout from '../views/MainLayout.vue';

// User components
import PetList from '../views/user/PetList.vue';
import ApplyList from '../views/user/ApplyList.vue';
import StandardList from '../views/user/StandardList.vue';
import PetDailyList from '../views/user/PetDailyList.vue';
import NoticeList from '../views/user/NoticeList.vue';
import DiagnosisList from '../views/user/DiagnosisList.vue';
import TjApply from '../views/user/TjApply.vue';
import TjDaily from '../views/user/TjDaily.vue';
import Assess from '../views/user/Assess.vue';
import UserProfile from '../views/user/UserProfile.vue';
import ChangePassword from '../views/user/ChangePassword.vue';

// Doctor components
import ApplyListDoctor from '../views/doctor/ApplyListDoctor.vue';
import DiagnosisListDoctor from '../views/doctor/DiagnosisListDoctor.vue';
import PetDailyListDoctor from '../views/doctor/PetDailyListDoctor.vue';
import NoticeDoctorList from '../views/doctor/NoticeDoctorList.vue';
import StandardDoctorList from '../views/doctor/StandardDoctorList.vue';
import TjApplyDoctor from '../views/doctor/TjApplyDoctor.vue';
import TjDailyDoctor from '../views/doctor/TjDailyDoctor.vue';
import FreeTime from '../views/doctor/FreeTime.vue';
import MedicineList from '../views/doctor/MedicineList.vue';
import MedicineRecordList from '../views/doctor/MedicineRecordList.vue';
import PrescribeMedicine from '../views/doctor/PrescribeMedicine.vue';

// Admin components
import UserList from '../views/admin/UserList.vue';

// Error pages
import NotFound from '../views/NotFound.vue';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'login',
    component: LoginPage
  },
  {
    path: '/register',
    name: 'register',
    component: RegisterPage
  },
  {
    path: '/forget-password',
    name: 'forget-password',
    component: ForgetPasswordPage
  },
  {
    path: '/home',
    name: 'home',
    component: MainLayout,
    redirect: (to) => {
      // 根据用户角色重定向到不同的首页
      const userInfo = getUserInfo();
      const role = userInfo?.role || ROLE_USER;
      if (role === ROLE_ADMIN) {
        return '/admin/users';
      } else if (role === ROLE_DOCTOR) {
        return '/doctor/apply';
      } else {
        return '/user/pets';
      }
    },
    children: [
      // ========== 普通用户路由 ==========
      {
        path: '/user/pets',
        name: 'user-pet-list',
        component: PetList,
        meta: { title: '宠物管理', role: 'user' }
      },
      {
        path: '/user/apply',
        name: 'user-apply-list',
        component: ApplyList,
        meta: { title: '预约管理', role: 'user' }
      },
      {
        path: '/user/standards',
        name: 'user-standard-list',
        component: StandardList,
        meta: { title: '健康标准', role: 'user' }
      },
      {
        path: '/user/pet-daily',
        name: 'user-pet-daily',
        component: PetDailyList,
        meta: { title: '宠物日志', role: 'user' }
      },
      {
        path: '/user/notices',
        name: 'user-notice-list',
        component: NoticeList,
        meta: { title: '健康指南', role: 'user' }
      },
      {
        path: '/user/diagnosis',
        name: 'user-diagnosis-list',
        component: DiagnosisList,
        meta: { title: '诊断记录', role: 'user' }
      },
      {
        path: '/user/tj-apply',
        name: 'user-tj-apply',
        component: TjApply,
        meta: { title: '预约统计', role: 'user' }
      },
      {
        path: '/user/tj-daily',
        name: 'user-tj-daily',
        component: TjDaily,
        meta: { title: '日志统计', role: 'user' }
      },
      {
        path: '/user/assess',
        name: 'user-assess',
        component: Assess,
        meta: { title: '健康评估', role: 'user' }
      },
      {
        path: '/user/free-time',
        name: 'user-free-time',
        component: FreeTime,
        meta: { title: '医生时间', role: 'user' }
      },
      {
        path: '/user/profile',
        name: 'user-profile',
        component: UserProfile,
        meta: { title: '个人信息', role: 'user' }
      },
      {
        path: '/user/change-password',
        name: 'user-change-password',
        component: ChangePassword,
        meta: { title: '修改密码', role: 'user' }
      },

      // ========== 医生路由 ==========
      {
        path: '/doctor/apply',
        name: 'doctor-apply-list',
        component: ApplyListDoctor,
        meta: { title: '预约管理', role: 'doctor' }
      },
      {
        path: '/doctor/diagnosis',
        name: 'doctor-diagnosis-list',
        component: DiagnosisListDoctor,
        meta: { title: '宠物健康史', role: 'doctor' }
      },
      {
        path: '/doctor/pet-daily',
        name: 'doctor-pet-daily',
        component: PetDailyListDoctor,
        meta: { title: '宠物日志', role: 'doctor' }
      },
      {
        path: '/doctor/notices',
        name: 'doctor-notice-list',
        component: NoticeDoctorList,
        meta: { title: '健康指南管理', role: 'doctor' }
      },
      {
        path: '/doctor/standards',
        name: 'doctor-standard-list',
        component: StandardDoctorList,
        meta: { title: '健康标准管理', role: 'doctor' }
      },
      {
        path: '/doctor/tj-apply',
        name: 'doctor-tj-apply',
        component: TjApplyDoctor,
        meta: { title: '预约统计', role: 'doctor' }
      },
      {
        path: '/doctor/tj-daily',
        name: 'doctor-tj-daily',
        component: TjDailyDoctor,
        meta: { title: '日志统计', role: 'doctor' }
      },
      {
        path: '/doctor/free-time',
        name: 'doctor-free-time',
        component: FreeTime,
        meta: { title: '时间管理', role: 'doctor' }
      },
      {
        path: '/doctor/medicine',
        name: 'doctor-medicine',
        component: MedicineList,
        meta: { title: '药品管理', role: 'doctor|admin' }
      },
      {
        path: '/doctor/medicine-record',
        name: 'doctor-medicine-record',
        component: MedicineRecordList,
        meta: { title: '开药记录', role: 'doctor|admin' }
      },
      {
        path: '/doctor/prescribe-medicine',
        name: 'doctor-prescribe-medicine',
        component: PrescribeMedicine,
        meta: { title: '开具药品', role: 'doctor' }
      },

      // ========== 管理员路由 ==========
      {
        path: '/admin/users',
        name: 'admin-user-list',
        component: UserList,
        meta: { title: '用户管理', role: 'admin' }
      }
    ]
  },
  // 404 catch-all route
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: NotFound
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

  // 路由守卫：根据用户角色进行访问控制
router.beforeEach((to, from, next) => {
  // 登录、注册和找回密码页面不需要角色检查
  if (to.path === '/' || to.path === '/register' || to.path === '/forget-password') {
    next();
    return;
  }
  
  // 获取用户信息
  const userInfo = getUserInfo();
  
  // 如果没有用户信息，重定向到登录页
  if (!userInfo) {
    next('/');
    return;
  }
  
  const userRole = userInfo.role || ROLE_USER;
  const routeRole = to.meta.role as string | undefined;
  
  // 如果路由需要特定角色，检查权限
  if (routeRole) {
    // 将数字角色转换为字符串用于匹配
    const userRoleStr = roleToString(userRole);
    
    // 管理员可以访问所有路由
    if (userRole === ROLE_ADMIN) {
      next();
      return;
    }
    
    // 支持多角色（用|分隔），例如 'doctor|admin'
    const allowedRoles = routeRole.split('|');
    if (allowedRoles.includes(userRoleStr)) {
      next();
      return;
    }
    
    // 检查角色是否匹配（兼容单角色格式）
    if (userRoleStr !== routeRole) {
      // 角色不匹配，重定向到对应角色的首页
      if (userRole === ROLE_DOCTOR) {
        next('/doctor/apply');
      } else if (userRole === ROLE_ADMIN) {
        next('/admin/users');
      } else {
        next('/user/pets');
      }
      return;
    }
  }
  
  next();
});

export default router;

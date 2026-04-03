import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '../stores/user'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue')
  },
  {
    path: '/',
    component: () => import('../layouts/MainLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/Dashboard.vue')
      },
      {
        path: 'inspection',
        name: 'InspectionList',
        component: () => import('../views/InspectionList.vue')
      },
      {
        path: 'inspection/create',
        name: 'InspectionCreate',
        component: () => import('../views/InspectionCreate.vue')
      },
      {
        path: 'inspection/:id',
        name: 'InspectionDetail',
        component: () => import('../views/InspectionDetail.vue')
      },
      {
        path: 'review',
        name: 'ReviewList',
        component: () => import('../views/ReviewList.vue'),
        meta: { requireReviewer: true }
      },
      {
        path: 'users',
        name: 'UserManage',
        component: () => import('../views/UserManage.vue'),
        meta: { requireAdmin: true }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  
  if (to.path !== '/login' && !userStore.isLoggedIn) {
    next('/login')
    return
  }
  
  if (to.meta.requireAdmin && !userStore.isAdmin) {
    next('/dashboard')
    return
  }
  
  if (to.path === '/login' && userStore.isLoggedIn) {
    next('/dashboard')
    return
  }
  
  next()
})

export default router

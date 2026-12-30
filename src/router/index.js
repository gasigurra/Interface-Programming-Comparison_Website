import { createRouter, createWebHistory } from 'vue-router'
import StartView from '../views/StartView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'Start',
      component: StartView
    },
    {
      path: '/arena/:id',
      name: 'ArenaView',
      component: () => import('../views/ArenaView.vue')
    },
    {
      path: '/select/:id',
      name: 'SelectView',
      component: () => import('../views/SelectView.vue')
    },
    {
      path: '/results/:id',
      name: 'ResultsView',
      component: () => import('../views/ResultsView.vue')
    },
    {
      path: '/dev',
      name: 'DevView',
      component: () => import('../views/DevView.vue')
    }
  ]
})

export default router

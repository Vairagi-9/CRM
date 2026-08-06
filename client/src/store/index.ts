import { configureStore } from '@reduxjs/toolkit'
import authReducer from './authSlice'
import companyReducer from './companySlice'
import taskReducer from './taskSlice'
import inventoryReducer from './inventorySlice'
import notificationReducer from './notificationSlice'; 
import reportReducer from './reportSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    company: companyReducer,
    tasks: taskReducer,
    inventory: inventoryReducer,
    notifications: notificationReducer,
    reports: reportReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

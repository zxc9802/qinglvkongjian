import type { ReactNode } from 'react';
import Home from './pages/Home';
import CreateMemory from './pages/CreateMemory';
import EditMemory from './pages/EditMemory';
import MemoryDetail from './pages/MemoryDetail';
import ImportantDates from './pages/ImportantDates';
import Messages from './pages/Messages';
import Invitations from './pages/Invitations';
import MemberSpace from './pages/MemberSpace';
import Profile from './pages/Profile';
import Login from './pages/Login';
import AdminPanel from './pages/AdminPanel';

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
}

const routes: RouteConfig[] = [
  {
    name: '时光轴',
    path: '/',
    element: <Home />,
  },
  {
    name: '创建回忆',
    path: '/create',
    element: <CreateMemory />,
  },
  {
    name: '编辑回忆',
    path: '/edit/:id',
    element: <EditMemory />,
    visible: false,
  },
  {
    name: '回忆详情',
    path: '/memory/:id',
    element: <MemoryDetail />,
    visible: false,
  },
  {
    name: '重要日期',
    path: '/dates',
    element: <ImportantDates />,
  },
  {
    name: '留言板',
    path: '/messages',
    element: <Messages />,
  },
  {
    name: '空间管理',
    path: '/invitations',
    element: <Invitations />,
  },
  {
    name: '成员空间',
    path: '/member/:memberId',
    element: <MemberSpace />,
    visible: false,
  },
  {
    name: '个人中心',
    path: '/profile',
    element: <Profile />,
    visible: false,
  },
  {
    name: '登录',
    path: '/login',
    element: <Login />,
    visible: false,
  },
  {
    name: '管理员后台',
    path: '/admin',
    element: <AdminPanel />,
    visible: false,
  },
];

export default routes;
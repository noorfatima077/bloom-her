import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Wallet,
  Sparkles,
  MessageCircle,
} from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/expenses', label: 'Expenses', icon: Wallet },
  { to: '/ai-transactions', label: 'AI Transactions', icon: Sparkles },
  { to: '/advisor', label: 'AI Advisor', icon: MessageCircle },
];
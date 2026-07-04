import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@contexts/AuthContext';
import { CartProvider } from '@contexts/CartContext';
import { ChatWindowsProvider } from '@contexts/ChatWindowsContext';
import { ProtectedRoute } from '@routes/ProtectedRoute';

import { MainLayout } from '@components/layout/MainLayout';
import { Home } from '@pages/Home/Home';
import { Catalog } from '@pages/Catalog/Catalog';
import { ProductDetail } from '@pages/ProductDetail/ProductDetail';
import { Cart } from '@pages/Cart/Cart';
import { Checkout } from '@pages/Checkout/Checkout';
import { Login } from '@pages/Auth/Login';
import { Register } from '@pages/Auth/Register';
import { ForgotPassword } from '@pages/Auth/ForgotPassword';
import { ResetPassword } from '@pages/Auth/ResetPassword';
import { Wishlist } from '@pages/Wishlist/Wishlist';
import { About } from '@pages/About/About';
import { Contact } from '@pages/About/Contact';
import { NotFound } from '@pages/NotFound/NotFound';

import { AccountLayout } from '@pages/Account/AccountLayout';
import { ProfileSettings } from '@pages/Account/ProfileSettings';
import { MyOrders } from '@pages/Account/MyOrders';
import { OrderDetail } from '@pages/Account/OrderDetail';
import { MyAddresses } from '@pages/Account/MyAddresses';

import { AdminLayout } from '@pages/Admin/AdminLayout';
import { AdminDashboard } from '@pages/Admin/AdminDashboard';
import { AdminProducts } from '@pages/Admin/AdminProducts';
import { AdminProductForm } from '@pages/Admin/AdminProductForm';
import { AdminOrders } from '@pages/Admin/AdminOrders';
import { AdminOrderDetail } from '@pages/Admin/AdminOrderDetail';
import { AdminCategories } from '@pages/Admin/AdminCategories';

/**
 * Componente raiz da aplicação. Define a árvore de providers de contexto
 * (autenticação, carrinho, janelas de chat) e todas as rotas, separadas
 * entre o layout público/cliente (`MainLayout`) e o painel administrativo
 * (`AdminLayout`), este último protegido por `ProtectedRoute` com
 * `requireAdmin`.
 */
export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <ChatWindowsProvider>
            <Toaster position="top-center" toastOptions={{ duration: 4000 }} />
            <Routes>
              {/* Rotas públicas e de cliente, com Header/Footer/Chat */}
              <Route element={<MainLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/catalogo" element={<Catalog />} />
                <Route path="/produto/:slug" element={<ProductDetail />} />
                <Route path="/carrinho" element={<Cart />} />
                <Route path="/sobre" element={<About />} />
                <Route path="/contato" element={<Contact />} />
                <Route path="/lista-de-desejos" element={<Wishlist />} />

                <Route path="/entrar" element={<Login />} />
                <Route path="/cadastrar" element={<Register />} />
                <Route path="/esqueci-senha" element={<ForgotPassword />} />
                <Route path="/redefinir-senha" element={<ResetPassword />} />

                <Route
                  path="/checkout"
                  element={
                    <ProtectedRoute>
                      <Checkout />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/conta"
                  element={
                    <ProtectedRoute>
                      <AccountLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<ProfileSettings />} />
                  <Route path="pedidos" element={<MyOrders />} />
                  <Route path="pedidos/:orderId" element={<OrderDetail />} />
                  <Route path="enderecos" element={<MyAddresses />} />
                </Route>

                <Route path="*" element={<NotFound />} />
              </Route>

              {/* Painel administrativo, sem Header/Footer do site público */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="produtos" element={<AdminProducts />} />
                <Route path="produtos/:productId" element={<AdminProductForm />} />
                <Route path="pedidos" element={<AdminOrders />} />
                <Route path="pedidos/:orderId" element={<AdminOrderDetail />} />
                <Route path="categorias" element={<AdminCategories />} />
              </Route>
            </Routes>
          </ChatWindowsProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

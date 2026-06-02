// Funcionalidad del panel de administrador
document.addEventListener('DOMContentLoaded', () => {
  // Verificar que el usuario sea administrador
  if (typeof AuthManager === 'undefined' || !AuthManager.isAuthenticated() || !AuthManager.isAdmin()) {
    alert('Acceso denegado. Solo administradores pueden acceder a esta página.');
    window.location.href = 'login.html';
    return;
  }

  // Elementos del DOM
  const logoutLink = document.getElementById('logoutLink');
  const tabButtons = document.querySelectorAll('.admin-tab-btn');
  const tabContents = document.querySelectorAll('.admin-tab-content');
  const orderStatusFilter = document.getElementById('orderStatusFilter');
  const adminOrdersList = document.getElementById('adminOrdersList');
  const adminCustomersList = document.getElementById('adminCustomersList');

  // Manejar cierre de sesión
  if (logoutLink) {
    logoutLink.addEventListener('click', (e) => {
      e.preventDefault();
      if (confirm('¿Estás seguro de que deseas cerrar sesión?')) {
        if (typeof AuthManager !== 'undefined') {
          AuthManager.logout();
        }
        window.location.href = 'index.html';
      }
    });
  }

  // Manejar cambio de tabs
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');

      // Remover active de todos los tabs y contenidos
      tabButtons.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      // Agregar active al tab seleccionado
      btn.classList.add('active');
      const targetContent = document.getElementById(`${targetTab}-tab`);
      if (targetContent) {
        targetContent.classList.add('active');

        // Cargar contenido según el tab
        if (targetTab === 'orders') {
          loadOrders();
        } else if (targetTab === 'customers') {
          loadCustomers();
        } else if (targetTab === 'analytics') {
          loadAnalytics();
        }
      }
    });
  });

  // Cargar estadísticas
  function loadStats() {
    const orders = JSON.parse(localStorage.getItem('orders') || '[]');
    
    // Calcular ventas totales
    const totalSales = orders.reduce((sum, order) => sum + (order.total || 0), 0);
    document.getElementById('totalSales').textContent = `$${totalSales.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    // Total de pedidos
    document.getElementById('totalOrders').textContent = orders.length;

    // Total de clientes únicos
    const uniqueCustomers = new Set(orders.map(order => order.shipping?.email || ''));
    document.getElementById('totalCustomers').textContent = uniqueCustomers.size;

    // Pedidos pendientes (processing)
    const pendingCount = orders.filter(order => {
      const orderDate = new Date(order.date);
      const now = new Date();
      const diffDays = Math.floor((now - orderDate) / (1000 * 60 * 60 * 24));
      return diffDays < 3;
    }).length;
    document.getElementById('pendingOrders').textContent = pendingCount;
  }

  // Formatear fecha
  function formatDate(dateString) {
    const date = new Date(dateString);
    const months = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    return `${date.getDate()} de ${months[date.getMonth()]}, ${date.getFullYear()}`;
  }

  // Obtener estado del pedido
  function getOrderStatus(orderDate) {
    const now = new Date();
    const diffTime = now - orderDate;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays >= 7) {
      return { status: 'delivered', text: 'Entregado' };
    } else if (diffDays >= 3) {
      return { status: 'shipping', text: 'En Tránsito' };
    } else {
      return { status: 'processing', text: 'Procesando' };
    }
  }

  // Cargar pedidos
  function loadOrders() {
    const orders = JSON.parse(localStorage.getItem('orders') || '[]');
    const selectedFilter = orderStatusFilter?.value || 'all';

    if (orders.length === 0) {
      adminOrdersList.innerHTML = `
        <div class="admin-empty-state">
          <i class="fas fa-shopping-bag"></i>
          <p>No hay pedidos registrados</p>
        </div>
      `;
      return;
    }

    // Ordenar por fecha (más recientes primero)
    const sortedOrders = [...orders].sort((a, b) => new Date(b.date) - new Date(a.date));

    // Filtrar por estado si es necesario
    const filteredOrders = selectedFilter === 'all' 
      ? sortedOrders 
      : sortedOrders.filter(order => {
          const orderDate = new Date(order.date);
          const status = getOrderStatus(orderDate);
          return status.status === selectedFilter;
        });

    adminOrdersList.innerHTML = filteredOrders.map(order => {
      const orderDate = new Date(order.date);
      const status = getOrderStatus(orderDate);
      const itemsCount = order.items.length;
      const totalFormatted = order.total.toLocaleString('es-MX', {
        style: 'currency',
        currency: 'MXN'
      });

      const paymentMethodText = {
        'card': 'Tarjeta',
        'transfer': 'Transferencia',
        'cash': 'Pago',
        'oxxo': 'OXXO'
      };

      return `
        <div class="admin-order-card">
          <div class="admin-order-header">
            <div class="admin-order-info">
              <h3>Pedido #${order.id}</h3>
              <p class="admin-order-date">${formatDate(order.date)}</p>
              <p class="admin-order-customer">
                <i class="fas fa-user"></i>
                ${order.shipping.firstName} ${order.shipping.lastName}
              </p>
            </div>
            <div class="admin-order-status">
              <span class="order-status-badge ${status.status}">${status.text}</span>
            </div>
          </div>
          <div class="admin-order-details">
            <div class="admin-order-item">
              <span><i class="fas fa-box"></i> ${itemsCount} producto${itemsCount !== 1 ? 's' : ''}</span>
              <span><i class="fas fa-dollar-sign"></i> ${totalFormatted}</span>
              <span><i class="fas fa-credit-card"></i> ${paymentMethodText[order.payment.method] || order.payment.method}</span>
            </div>
            <div class="admin-order-address">
              <p><strong>Dirección de envío:</strong></p>
              <p>${order.shipping.address}, ${order.shipping.city}, ${order.shipping.state} ${order.shipping.zipCode}</p>
              <p>Tel: ${order.shipping.phone} | Email: ${order.shipping.email}</p>
            </div>
            <div class="admin-order-products">
              <p><strong>Productos:</strong></p>
              <ul>
                ${order.items.map(item => `<li>${item.name} x${item.quantity} - $${(item.price * item.quantity).toLocaleString('es-MX')}</li>`).join('')}
              </ul>
            </div>
          </div>
          <div class="admin-order-actions">
            <button class="admin-btn secondary" onclick="viewOrderDetails(${order.id})">
              <i class="fas fa-eye"></i> Ver Detalles
            </button>
            <button class="admin-btn primary" onclick="updateOrderStatus(${order.id}, '${status.status}')">
              <i class="fas fa-edit"></i> Actualizar Estado
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  // Cargar clientes
  function loadCustomers() {
    const orders = JSON.parse(localStorage.getItem('orders') || '[]');
    
    if (orders.length === 0) {
      adminCustomersList.innerHTML = `
        <div class="admin-empty-state">
          <i class="fas fa-users"></i>
          <p>No hay clientes registrados</p>
        </div>
      `;
      return;
    }

    // Agrupar por email del cliente
    const customersMap = new Map();
    orders.forEach(order => {
      const email = order.shipping?.email || 'sin-email';
      if (!customersMap.has(email)) {
        customersMap.set(email, {
          email: email,
          name: `${order.shipping.firstName} ${order.shipping.lastName}`,
          phone: order.shipping.phone,
          totalOrders: 0,
          totalSpent: 0,
          lastOrder: order.date
        });
      }
      const customer = customersMap.get(email);
      customer.totalOrders += 1;
      customer.totalSpent += order.total || 0;
      if (new Date(order.date) > new Date(customer.lastOrder)) {
        customer.lastOrder = order.date;
      }
    });

    const customers = Array.from(customersMap.values());
    customers.sort((a, b) => b.totalSpent - a.totalSpent);

    adminCustomersList.innerHTML = customers.map(customer => `
      <div class="admin-customer-card">
        <div class="admin-customer-header">
          <div class="admin-customer-avatar">
            <i class="fas fa-user"></i>
          </div>
          <div class="admin-customer-info">
            <h3>${customer.name}</h3>
            <p><i class="fas fa-envelope"></i> ${customer.email}</p>
            <p><i class="fas fa-phone"></i> ${customer.phone}</p>
          </div>
        </div>
        <div class="admin-customer-stats">
          <div class="customer-stat">
            <span class="stat-label">Pedidos</span>
            <span class="stat-value">${customer.totalOrders}</span>
          </div>
          <div class="customer-stat">
            <span class="stat-label">Total Gastado</span>
            <span class="stat-value">$${customer.totalSpent.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div class="customer-stat">
            <span class="stat-label">Último Pedido</span>
            <span class="stat-value">${formatDate(customer.lastOrder)}</span>
          </div>
        </div>
      </div>
    `).join('');
  }

  // Cargar análisis
  function loadAnalytics() {
    const orders = JSON.parse(localStorage.getItem('orders') || '[]');
    
    // Análisis por método de pago
    const paymentMethods = {};
    orders.forEach(order => {
      const method = order.payment?.method || 'unknown';
      paymentMethods[method] = (paymentMethods[method] || 0) + 1;
    });

    const paymentMethodChart = document.getElementById('paymentMethodChart');
    if (paymentMethodChart) {
      const paymentMethodText = {
        'card': 'Tarjeta',
        'transfer': 'Transferencia',
        'cash': 'Pago',
        'oxxo': 'OXXO',
        'unknown': 'Desconocido'
      };

      paymentMethodChart.innerHTML = Object.entries(paymentMethods).map(([method, count]) => {
        const percentage = orders.length > 0 ? ((count / orders.length) * 100).toFixed(1) : 0;
        return `
          <div class="chart-item">
            <div class="chart-label">
              <span>${paymentMethodText[method] || method}</span>
              <span class="chart-value">${count} (${percentage}%)</span>
            </div>
            <div class="chart-bar">
              <div class="chart-fill" style="width: ${percentage}%"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    // Análisis por estado de pedido
    const orderStatuses = { processing: 0, shipping: 0, delivered: 0 };
    orders.forEach(order => {
      const orderDate = new Date(order.date);
      const status = getOrderStatus(orderDate);
      orderStatuses[status.status] = (orderStatuses[status.status] || 0) + 1;
    });

    const orderStatusChart = document.getElementById('orderStatusChart');
    if (orderStatusChart) {
      const statusTexts = {
        'processing': 'Procesando',
        'shipping': 'En Tránsito',
        'delivered': 'Entregado'
      };

      orderStatusChart.innerHTML = Object.entries(orderStatuses).map(([status, count]) => {
        const percentage = orders.length > 0 ? ((count / orders.length) * 100).toFixed(1) : 0;
        return `
          <div class="chart-item">
            <div class="chart-label">
              <span>${statusTexts[status]}</span>
              <span class="chart-value">${count} (${percentage}%)</span>
            </div>
            <div class="chart-bar">
              <div class="chart-fill" style="width: ${percentage}%"></div>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  // Filtrar pedidos por estado
  if (orderStatusFilter) {
    orderStatusFilter.addEventListener('change', loadOrders);
  }

  // Funciones globales para botones
  window.viewOrderDetails = function(orderId) {
    const orders = JSON.parse(localStorage.getItem('orders') || '[]');
    const order = orders.find(o => o.id === orderId);
    
    if (!order) {
      alert('Pedido no encontrado');
      return;
    }

    const status = getOrderStatus(new Date(order.date));
    const itemsList = order.items.map(item => 
      `• ${item.name} x${item.quantity} - $${(item.price * item.quantity).toLocaleString('es-MX')}`
    ).join('\n');

    alert(`DETALLES DEL PEDIDO #${order.id}

Fecha: ${formatDate(order.date)}
Estado: ${status.text}

CLIENTE:
${order.shipping.firstName} ${order.shipping.lastName}
${order.shipping.email}
Tel: ${order.shipping.phone}

DIRECCIÓN:
${order.shipping.address}
${order.shipping.city}, ${order.shipping.state} ${order.shipping.zipCode}
${order.shipping.references ? `Referencias: ${order.shipping.references}` : ''}

PRODUCTOS:
${itemsList}

Método de Pago: ${order.payment.method}
Total: $${order.total.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
  };

  window.updateOrderStatus = function(orderId, currentStatus) {
    const newStatus = prompt(`Estado actual: ${currentStatus}\n\nIngresa el nuevo estado:\n- processing\n- shipping\n- delivered`, currentStatus);
    
    if (newStatus && ['processing', 'shipping', 'delivered'].includes(newStatus)) {
      // En una aplicación real, esto actualizaría el estado en el servidor
      // Por ahora, solo mostramos un mensaje
      alert(`Estado del pedido #${orderId} actualizado a: ${newStatus}`);
      loadOrders();
    }
  };

  // Cargar datos iniciales
  loadStats();
  loadOrders();
});


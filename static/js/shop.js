async function loadProducts() {
  const el = document.getElementById('products');

  el.innerHTML = '<div class="spinner"></div>';

  try {
    const res = await fetch('/api/products');
    const data = await res.json();

    if (!data.length) {
      el.innerHTML = `
        <div style="text-align: center; padding: 40px;">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" fill="currentColor" class="bi bi-inbox" viewBox="0 0 16 16" style="opacity: 0.3;">
            <path d="M4.98 4a.5.5 0 0 0-.39.188L1.54 8H6a.5.5 0 0 1 .5.5 1.5 1.5 0 1 0 3 0A.5.5 0 0 1 10 8h4.46l-3.05-3.812A.5.5 0 0 0 11.02 4H4.98zm9.954 5H10.45a2.5 2.5 0 0 1-4.9 0H1.066l.32 2.562a.5.5 0 0 0 .497.438h12.234a.5.5 0 0 0 .496-.438L14.933 9zM3.809 3.563A1.5 1.5 0 0 1 4.981 3h6.038a1.5 1.5 0 0 1 1.172.563l3.7 4.625a.5.5 0 0 1 .105.374l-.39 3.124A1.5 1.5 0 0 1 14.117 13H1.883a1.5 1.5 0 0 1-1.489-1.314l-.39-3.124a.5.5 0 0 1 .106-.374l3.7-4.625z"/>
          </svg>
          <p style="margin-top: 16px; color: var(--muted);">No products available</p>
        </div>
      `;
      return;
    }

    const list = document.createElement('div');
    list.className = 'product-list';

    data.forEach(p => {
      const card = document.createElement('div');
      card.className = 'product-card';

      card.innerHTML = `
        <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 8px;">
          <div style="width: 48px; height: 48px; border-radius: 8px; background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1)); display: flex; align-items: center; justify-content: center;">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" class="bi bi-box-seam" viewBox="0 0 16 16" style="color: var(--primary);">
              <path d="M8 7.388l5.223 2.611-5.223 2.612-5.223-2.612L8 7.388zm-.584-2.822L11 3.238v1.724l-3.584 1.792L4.416 5.093v-1.724l3.001 1.501zm.584 4.887L11 8.889v1.724l-3.584 1.792L4.416 10.613v-1.724l3.001 1.501z"/>
              <path d="M12.923 2.158A1.5 1.5 0 0 0 11.5 2h-7A1.5 1.5 0 0 0 3.077 2.158L0 4.5v6.975l8 4.025 8-4.025V4.5l-3.077-2.342zM8 15.025L1 11.05V5.981l7 3.513 7-3.513v5.069L8 15.025z"/>
            </svg>
          </div>
          <div style="flex: 1;">
            <div class="name">${p.name}</div>
            ${p.category ? `<div style="font-size: 12px; color: var(--muted); margin-top: 2px;">${p.category}</div>` : ''}
          </div>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 12px;">
          <div class="price">₹${parseFloat(p.price).toFixed(2)}</div>
          <button class="add-to-cart-btn" data-product='${JSON.stringify(p)}'>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" style="margin-right: 6px;">
              <path d="M0 1.5A.5.5 0 0 1 .5 1H2a.5.5 0 0 1 .485.379L2.89 3H14.5a.5.5 0 0 1 .491.592l-1.5 8A.5.5 0 0 1 13 12H4a.5.5 0 0 1-.491-.408L2.01 3.607 1.61 2H.5a.5.5 0 0 1-.5-.5zM5 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-7 1a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/>
            </svg>
            Add to Cart
          </button>
        </div>
      `;

      const button = card.querySelector('.add-to-cart-btn');
      button.addEventListener('click', (e) => {
        e.preventDefault();
        const product = JSON.parse(e.currentTarget.getAttribute('data-product'));
        addToCart(product, e.currentTarget);
      });

      list.appendChild(card);
    });

    el.innerHTML = '';
    el.appendChild(list);

  } catch (e) {
    el.innerHTML = `
      <div style="text-align: center; padding: 40px;">
        <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" fill="currentColor" viewBox="0 0 16 16" style="opacity: 0.3; color: var(--danger);">
          <path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767L8.982 1.566zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5zm.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/>
        </svg>
        <p style="margin-top: 16px; color: var(--danger);">Failed to load products</p>
        <button onclick="loadProducts()" style="margin-top: 12px; padding: 8px 16px; background: var(--primary); color: white; border: none; border-radius: 8px; cursor: pointer;">Retry</button>
      </div>
    `;
    console.error(e);
  }
}

function addToCart(product, button) {
  const cart = JSON.parse(localStorage.getItem('cart') || '[]');
  cart.push(product);
  localStorage.setItem('cart', JSON.stringify(cart));

  const originalText = button.innerHTML;
  button.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" style="margin-right: 6px;">
      <path d="M10.97 4.97a.75.75 0 0 1 1.07 1.05l-3.99 4.99a.75.75 0 0 1-1.08.02L4.324 8.384a.75.75 0 1 1 1.06-1.06l2.094 2.093 3.473-4.425a.267.267 0 0 1 .02-.022z"/>
    </svg>
    Added!
  `;
  button.style.background = 'linear-gradient(135deg, #10b981, #059669)';
  button.disabled = true;

  try {
    const cartCountEl = document.querySelector('.cart-count');
    if (cartCountEl) {
      cartCountEl.innerText = cart.length;
      cartCountEl.style.animation = 'none';
      setTimeout(() => {
        cartCountEl.style.animation = 'pop 0.3s ease';
      }, 10);
    }
  } catch (e) {
    console.error('Error updating cart count:', e);
  }

  setTimeout(() => {
    button.innerHTML = originalText;
    button.style.background = '';
    button.disabled = false;
  }, 1500);
}

loadProducts();

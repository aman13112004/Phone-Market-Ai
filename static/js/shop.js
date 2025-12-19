async function loadProducts(){
  const el = document.getElementById('products');
  el.innerText = 'Loading...';
  try{
    const res = await fetch('/api/products');
    const data = await res.json();
    if(!data.length){ el.innerText='No products'; return }
    const list = document.createElement('div');
    list.className='product-grid';
    data.forEach(p=>{
      const card = document.createElement('div');
      card.className='product-card';
      card.innerHTML = `<div class="name">${p.name}</div><div class="price">₹${p.price}</div><div><button>Add</button></div>`;
      card.querySelector('button').addEventListener('click', ()=>{
        const cart = JSON.parse(localStorage.getItem('cart')||'[]');
        cart.push(p);
        localStorage.setItem('cart', JSON.stringify(cart));
        alert('Added to cart');
        try{ document.querySelector('.cart-count').innerText = cart.length }catch(e){}
      });
      list.appendChild(card);
    });
    el.innerHTML=''; el.appendChild(list);
  }catch(e){ el.innerText='Failed to load'; console.error(e) }
}
loadProducts();
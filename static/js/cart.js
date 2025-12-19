// --- Core Functions ---

/**
 * Removes a specific item (by barcode) from the local storage cart array.
 * @param {string} barcode - The barcode of the item to remove.
 */
function deleteCartItem(barcode) {
    let cart = JSON.parse(localStorage.getItem('cart') || '[]');
    
    // Find the index of the first item with the matching barcode
    const indexToDelete = cart.findIndex(item => item.barcode === barcode);

    if (indexToDelete !== -1) {
        // Remove only that specific instance of the item
        cart.splice(indexToDelete, 1);
        
        // Save the updated cart back to local storage
        localStorage.setItem('cart', JSON.stringify(cart));
        
        // Re-render the cart UI and update the count on the FAB
        renderCart();
        window.dispatchEvent(new Event('storage')); // Trigger update for FAB count
    }
}

/**
 * Renders the cart contents in the UI, including item details and the removal button.
 */
function renderCart() {
    const el = document.getElementById('cart-contents');
    const totalDisplay = document.getElementById('cart-total-display');
    const emptyMessage = document.getElementById('empty-cart-message');
    
    // 1. Get and Parse Cart Data
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    let total = 0;

    // 2. Handle Empty Cart State
    if (!cart.length) {
        if (el) el.innerHTML = '';
        if (emptyMessage) emptyMessage.style.display = 'block';
        if (totalDisplay) totalDisplay.innerText = '₹0.00';
        // Hide total display container
        const totalContainer = totalDisplay ? totalDisplay.closest('.d-flex') : null;
        if (totalContainer) totalContainer.style.display = 'none';
        
        return;
    }

    // Show total display and hide empty message
    if (emptyMessage) emptyMessage.style.display = 'none';
    const totalContainer = totalDisplay ? totalDisplay.closest('.d-flex') : null;
    if (totalContainer) totalContainer.style.display = 'flex';
    
    // 3. Render Cart Items
    if (el) el.innerHTML = '';
    
    const container = document.createElement('div');
    container.className = 'd-flex flex-column gap-3';

    cart.forEach((p) => {
        const itemTotal = parseFloat(p.price || 0);
        total += itemTotal;
        
        const row = document.createElement('div');
        row.className = 'card p-3 shadow-sm border-0'; 
        
        // --- Extreme Right Layout Change ---
        // Uses d-flex justify-content-between for full width item distribution
        row.innerHTML = `
            <div class="d-flex justify-content-between align-items-center w-100">
                
                <div class="me-3">
                    <h5 class="mb-0 text-dark">${p.name}</h5>
                </div>
                
                <div class="d-flex align-items-center">
                    <p class="text-dark fw-bold mb-0 me-3">₹${itemTotal.toFixed(2)}</p>
                    
                    <button class="btn btn-sm btn-link text-danger p-0 delete-item" data-barcode="${p.barcode}" title="Remove Item">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" class="bi bi-trash-fill" viewBox="0 0 16 16">
                            <path d="M2.5 1a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1H3v9a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V4h.5a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1H10a1 1 0 0 0-1-1H7.5a1 1 0 0 0-1 1zm3 3h2a.5.5 0 0 1 0 1H5.5a.5.5 0 0 1 0-1zm4.5 0h2a.5.5 0 0 1 0 1H10a.5.5 0 0 1 0-1z"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
        container.appendChild(row);
    });
    
    if (el) el.appendChild(container);
    
    // 4. Update Total Display
    if (totalDisplay) {
        totalDisplay.innerText = `₹${total.toFixed(2)}`;
    }

    // 5. Attach Event Listeners to the new buttons
    document.querySelectorAll('.delete-item').forEach(button => {
        button.addEventListener('click', (e) => {
            const barcode = e.currentTarget.getAttribute('data-barcode');
            deleteCartItem(barcode);
        });
    });
}


// --- Event Handlers & Initialization ---

document.getElementById('checkout').addEventListener('click', async () => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    if (!cart.length) { 
        alert('Your cart is empty. Please add items before checking out.'); 
        return; 
    }
    
    const checkoutButton = document.getElementById('checkout');
    checkoutButton.disabled = true;
    checkoutButton.innerText = 'Processing...';

    try {
        const res = await fetch('/checkout', {
            method: 'POST', 
            headers: {'Content-Type': 'application/json'}, 
            body: JSON.stringify({ cart })
        });
        
        if (!res.ok) { 
            const j = await res.json(); 
            alert(j.error || 'Checkout failed. Please try again.'); 
            return; 
        }
        
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); 
        a.href = url; 
        a.download = 'receipt.pdf'; 
        document.body.appendChild(a); 
        a.click(); 
        a.remove();
        
        localStorage.removeItem('cart');
        
        renderCart();
        window.dispatchEvent(new Event('storage'));

        alert('Checkout successful! Receipt downloaded.');

    } catch (e) {
        alert('An error occurred during checkout.');
    } finally {
        checkoutButton.disabled = false;
        checkoutButton.innerHTML = 'Checkout & Download Receipt 🧾';
    }
});

// Initial load
renderCart();
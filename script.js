/**
 * Le Champion - Custom Script
 * Gestion du panier et des interactions
 */

document.addEventListener('DOMContentLoaded', () => {
    loadHeaderFooter();
    initCart();
    initReservation();
    initModalLogic();
    initOrderPage();
    initSearch();
    injectCartOffcanvas();
    initGameRegistration();
    setupCartOffcanvas();
    initCurrencyReplacement();
});

// --- Chargement Header/Footer Dynamique ---

async function loadHeaderFooter() {
    try {
        // Chargement du Header
        const headerRes = await fetch('header.html');
        if (headerRes.ok) {
            const headerHtml = await headerRes.text();
            const headerPlaceholder = document.getElementById('header-placeholder');
            if (headerPlaceholder) headerPlaceholder.innerHTML = headerHtml;
        }

        // Chargement du Footer
        const footerRes = await fetch('footer.html');
        if (footerRes.ok) {
            const footerHtml = await footerRes.text();
            const footerPlaceholder = document.getElementById('footer-placeholder');
            if (footerPlaceholder) footerPlaceholder.innerHTML = footerHtml;
        }

        // Activation du lien courant dans le menu
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        const navLinks = document.querySelectorAll('#navmenu a');
        navLinks.forEach(link => {
            // Nettoyage de la classe active par défaut du fichier chargé
            link.classList.remove('active');
            // Comparaison simple du href
            if (link.getAttribute('href') === currentPage) {
                link.classList.add('active');
            }
        });

        // Initialisation du menu mobile (logique extraite de main.js)
        const mobileNavToggleBtn = document.querySelector('.mobile-nav-toggle');
        if (mobileNavToggleBtn) {
            mobileNavToggleBtn.addEventListener('click', function() {
                document.querySelector('body').classList.toggle('mobile-nav-active');
                this.classList.toggle('bi-list');
                this.classList.toggle('bi-x');
            });
        }
        
        // Gestion de la fermeture du menu mobile au clic sur un lien
        document.querySelectorAll('#navmenu a').forEach(navmenu => {
            navmenu.addEventListener('click', () => {
                if (document.querySelector('.mobile-nav-active')) {
                    document.querySelector('body').classList.remove('mobile-nav-active');
                    if (mobileNavToggleBtn) {
                        mobileNavToggleBtn.classList.toggle('bi-list');
                        mobileNavToggleBtn.classList.toggle('bi-x');
                    }
                }
            });
        });

        // Force la mise à jour du style du header (fond noir/transparent)
        window.dispatchEvent(new Event('scroll'));

        // Sécurité finale : Supprime le preloader s'il est encore là
        const preloader = document.querySelector('#preloader');
        if (preloader) preloader.remove();

        // Mise à jour du compteur du panier dans le nouveau header
        updateCartCount();

        // Appliquer le remplacement de devise sur le contenu chargé
        initCurrencyReplacement();

    } catch (error) {
        console.error("Erreur lors du chargement du header/footer :", error);
        // Sécurité : Supprime le preloader même en cas d'erreur pour ne pas bloquer la page
        const preloader = document.querySelector('#preloader');
        if (preloader) preloader.remove();
    }
}

// --- Gestion du Panier ---

let cart = JSON.parse(localStorage.getItem('champion_cart')) || [];

function initCart() {
    updateCartCount();
    
    // Écouteurs pour les boutons "Ajouter au panier"
    const addBtns = document.querySelectorAll('.btn-add-cart');
    addBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const id = btn.dataset.id || Date.now(); // Fallback ID
            const name = btn.dataset.name;
            const price = parseInt(btn.dataset.price);
            
            addToCart({ id, name, price, quantity: 1, notes: '' });
        });
    });

    // Si on est sur la page de commande, afficher le panier
    if (window.location.pathname.includes('order.html')) {
        renderCartPage();
    }
}

function addToCart(product) {
    // On considère un item différent si les notes sont différentes
    const existingItem = cart.find(item => item.name === product.name && item.notes === product.notes);
    
    if (existingItem) {
        existingItem.quantity += product.quantity || 1;
    } else {
        cart.push(product);
    }
    
    saveCart();
    updateCartCount();
    renderCartOffcanvas(); // Mettre à jour le panneau latéral
    showNotification(`Ajouté : ${product.name}`);
}

function removeFromCart(index) {
    cart.splice(index, 1);
    saveCart();
    renderCartPage();
    renderCartOffcanvas();
    updateCartCount();
}

function updateQuantity(index, change) {
    if (cart[index].quantity + change > 0) {
        cart[index].quantity += change;
    } else {
        // Optionnel : supprimer si quantité = 0
        // cart.splice(index, 1);
    }
    saveCart();
    renderCartPage();
    renderCartOffcanvas();
    updateCartCount();
}

function saveCart() {
    localStorage.setItem('champion_cart', JSON.stringify(cart));
}

function updateCartCount() {
    const countElements = document.querySelectorAll('.cart-count');
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    countElements.forEach(el => el.textContent = totalItems);
}

function renderCartPage() {
    const cartContainer = document.querySelector('.cart-items');
    const totalContainer = document.querySelector('.cart-total');
    
    if (!cartContainer) return;

    cartContainer.innerHTML = '';
    let total = 0;

    if (cart.length === 0) {
        cartContainer.innerHTML = '<li class="list-group-item">Votre panier est vide.</li>';
    } else {
        cart.forEach((item, index) => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;
            
            const li = document.createElement('li');
            li.className = 'list-group-item d-flex justify-content-between align-items-center';
            li.innerHTML = `
                <div>
                    <h6 class="my-0">${item.name}</h6>
                    <small class="text-muted">${item.price} FCFA x ${item.quantity}</small>
                    ${item.notes ? `<br><small class="text-danger">Note: ${item.notes}</small>` : ''}
                </div>
                <div class="d-flex align-items-center">
                    <span class="text-muted me-3">${itemTotal} FCFA</span>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-secondary" onclick="updateQuantity(${index}, -1)">-</button>
                        <button class="btn btn-outline-secondary" onclick="updateQuantity(${index}, 1)">+</button>
                        <button class="btn btn-outline-danger" onclick="removeFromCart(${index})"><i class="bi bi-trash"></i></button>
                    </div>
                </div>
            `;
            cartContainer.appendChild(li);
        });
    }

    if (totalContainer) {
        totalContainer.textContent = `${total} FCFA`;
    }
}

function showNotification(message) {
    // Création du conteneur s'il n'existe pas
    let container = document.getElementById('custom-toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'custom-toast-container';
        container.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 10000;';
        document.body.appendChild(container);
    }

    // Création de l'élément de notification
    const toastEl = document.createElement('div');
    toastEl.className = 'toast show align-items-center';
    toastEl.setAttribute('role', 'alert');
    toastEl.style.cssText = 'background-color: #1a1814; color: #fff; border: 1px solid #cda45e; margin-bottom: 10px; min-width: 250px; box-shadow: 0 5px 15px rgba(0,0,0,0.5);';
    
    toastEl.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">
                <i class="bi bi-check-circle-fill" style="color: #cda45e; margin-right: 8px;"></i>
                ${message}
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" onclick="this.closest('.toast').remove()" aria-label="Close"></button>
        </div>
    `;

    container.appendChild(toastEl);

    // Suppression automatique après 3 secondes
    setTimeout(() => {
        if (toastEl && toastEl.parentNode) {
            toastEl.style.transition = 'opacity 0.5s ease';
            toastEl.style.opacity = '0';
            setTimeout(() => toastEl.remove(), 500);
        }
    }, 3000);
}

// --- Logique Modale & Commande Directe ---

function initModalLogic() {
    const modalAddToCartBtn = document.getElementById('modalAddToCartBtn');
    const modalDirectOrderBtn = document.getElementById('modalDirectOrderBtn');

    if (modalAddToCartBtn) {
        modalAddToCartBtn.addEventListener('click', () => {
            const name = document.getElementById('menuModalTitle').textContent;
            // Extraction du prix (suppose format "10.000 FCFA")
            const priceText = document.getElementById('menuModalPrice').textContent;
            const price = parseInt(priceText.replace(/[^0-9]/g, ''));
            const notes = document.getElementById('menuModalNotes').value;

            addToCart({ id: Date.now(), name, price, quantity: 1, notes });
            
            // Fermer la modale
            const modalEl = document.getElementById('menuModal');
            const modal = bootstrap.Modal.getInstance(modalEl);
            modal.hide();
        });
    }

    if (modalDirectOrderBtn) {
        modalDirectOrderBtn.addEventListener('click', () => {
            const name = document.getElementById('menuModalTitle').textContent;
            const priceText = document.getElementById('menuModalPrice').textContent;
            const price = parseInt(priceText.replace(/[^0-9]/g, ''));
            const notes = document.getElementById('menuModalNotes').value;

            // Redirection vers order.html avec paramètres
            const params = new URLSearchParams({
                menu: name,
                price: price,
                notes: notes
            });
            window.location.href = `order.html?${params.toString()}`;
        });
    }
}

function initOrderPage() {
    if (!window.location.pathname.includes('order.html')) return;

    const urlParams = new URLSearchParams(window.location.search);
    const menu = urlParams.get('menu');
    const notes = urlParams.get('notes');

    if (menu) {
        document.getElementById('menu').value = menu;
        if (notes) document.getElementById('order-notes').value = notes;
        document.getElementById('quantity').value = 1;
    }
}

// --- Gestion de la Recherche (Accueil -> Menu) ---

function initSearch() {
    // Vérifier si on est sur la page menu et s'il y a un paramètre de recherche
    if (window.location.pathname.includes('menu.html')) {
        const urlParams = new URLSearchParams(window.location.search);
        const searchQuery = urlParams.get('search');
        
        if (searchQuery) {
            const searchInput = document.getElementById('menu-search');
            if (searchInput) {
                searchInput.value = searchQuery;
                // Déclencher l'événement 'input' pour que le filtre de main.js s'active
                searchInput.dispatchEvent(new Event('input'));
            }
        }
    }

    // Gestion du bouton de recherche sur la page d'accueil
    const homeSearchBtn = document.getElementById('home-search-btn');
    const homeSearchInput = document.getElementById('home-search');
    
    if (homeSearchBtn && homeSearchInput) {
        homeSearchBtn.addEventListener('click', () => {
            const query = homeSearchInput.value.trim();
            if (query) {
                window.location.href = 'menu.html?search=' + encodeURIComponent(query);
            }
        });
    }
}

// --- Panier Latéral (Offcanvas) ---

function injectCartOffcanvas() {
    // Vérifier si le panneau existe déjà
    if (document.getElementById('cartOffcanvas')) return;

    const offcanvasHTML = `
    <div class="offcanvas offcanvas-end" tabindex="-1" id="cartOffcanvas" aria-labelledby="cartOffcanvasLabel" style="z-index: 10000;">
      <div class="offcanvas-header" style="background-color: #0c0b09; color: #cda45e; border-bottom: 1px solid #37332a;">
        <h5 class="offcanvas-title" id="cartOffcanvasLabel">Votre Panier</h5>
        <button type="button" class="btn-close btn-close-white text-reset" data-bs-dismiss="offcanvas" aria-label="Close"></button>
      </div>
      <div class="offcanvas-body d-flex flex-column" style="background-color: #1a1814; color: #fff;">
        <div class="flex-grow-1 overflow-auto">
            <ul class="list-group list-group-flush cart-items-offcanvas">
                <!-- Les éléments seront injectés ici -->
            </ul>
        </div>
        <div class="mt-3 border-top pt-3" style="border-color: #37332a !important;">
            <div class="d-flex justify-content-between align-items-center mb-3">
                <strong>Total:</strong>
                <span class="cart-total-offcanvas fs-5 fw-bold" style="color: #cda45e;">0 FCFA</span>
            </div>
            <a href="order.html" class="btn w-100 rounded-pill" style="background-color: #cda45e; color: #fff;">Finaliser la commande</a>
        </div>
      </div>
    </div>
    `;
    document.body.insertAdjacentHTML('beforeend', offcanvasHTML);
}

function setupCartOffcanvas() {
    const cartOffcanvas = document.getElementById('cartOffcanvas');
    if (cartOffcanvas) {
        // Mettre à jour le contenu juste avant que le panier ne s'affiche
        cartOffcanvas.addEventListener('show.bs.offcanvas', function () {
            renderCartOffcanvas();
        });
    }
}

function renderCartOffcanvas() {
    const container = document.querySelector('.cart-items-offcanvas');
    const totalEl = document.querySelector('.cart-total-offcanvas');
    if (!container) return;

    container.innerHTML = '';
    let total = 0;

    if (cart.length === 0) {
        container.innerHTML = '<li class="list-group-item text-center text-muted bg-transparent border-0">Votre panier est vide.</li>';
    } else {
        cart.forEach((item, index) => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;
            
            const li = document.createElement('li');
            li.className = 'list-group-item d-flex justify-content-between align-items-center px-0 bg-transparent text-white border-bottom border-secondary';
            li.innerHTML = `
                <div class="me-2">
                    <div class="fw-bold" style="color: #cda45e;">${item.name}</div>
                    <small class="text-muted">${item.price} FCFA x ${item.quantity}</small>
                    ${item.notes ? `<div class="text-danger" style="font-size: 0.75rem;">${item.notes}</div>` : ''}
                </div>
                <div class="d-flex align-items-center">
                    <span class="me-3">${itemTotal}</span>
                    <button class="btn btn-sm btn-outline-danger border-0" onclick="removeFromCart(${index})"><i class="bi bi-trash"></i></button>
                </div>
            `;
            container.appendChild(li);
        });
    }

    if (totalEl) {
        totalEl.textContent = `${total} FCFA`;
    }
}

// --- Gestion Réservation ---

function initReservation() {
    const form = document.querySelector('form[action="forms/book-a-table.php"]');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault(); // Empêcher l'envoi réel PHP pour la démo
            alert("Merci ! Votre demande de réservation a été simulée avec succès.");
            form.reset();
        });
    }
}

// --- Gestion Inscription Jeux ---

function initGameRegistration() {
    // Gestion des boutons d'inscription
    document.querySelectorAll('[data-bs-target="#registerModal"]').forEach(button => {
        button.addEventListener('click', (e) => {
            const gameName = e.target.getAttribute('data-game');
            document.getElementById('registerGame').value = gameName;
        });
    });

    // Gestion du formulaire d'inscription
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('registerName').value;
            const email = document.getElementById('registerEmail').value;
            const game = document.getElementById('registerGame').value;

            // Simulation d'inscription (en production, envoyer à un serveur)
            alert(`Merci ${name} ! Votre inscription pour "${game}" a été enregistrée avec l'email ${email}.`);

            // Fermer le modal et réinitialiser le formulaire
            const modal = bootstrap.Modal.getInstance(document.getElementById('registerModal'));
            modal.hide();
            registerForm.reset();
        });
    }
}

// --- Remplacement Devise ($ -> FCFA) ---

function initCurrencyReplacement() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while(node = walker.nextNode()) {
        if (node.parentNode.tagName === 'SCRIPT' || node.parentNode.tagName === 'STYLE') continue;
        if (node.nodeValue.includes('$')) {
            // Remplace $XX ou XX$ par XX FCFA pour un meilleur formatage
            let text = node.nodeValue.replace(/\$\s*(\d+(?:[.,]\d+)?)/g, '$1 FCFA').replace(/(\d+(?:[.,]\d+)?)\s*\$/g, '$1 FCFA');
            node.nodeValue = text.replace(/\$/g, ' FCFA');
        }
    }
}
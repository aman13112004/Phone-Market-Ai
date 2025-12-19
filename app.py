import os, io, sqlite3, datetime
from functools import wraps
from flask import Flask, render_template, request, jsonify, g, redirect, url_for, session, send_file, flash
from werkzeug.security import check_password_hash, generate_password_hash
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
# Ensure 'models.recommender' is available in your project structure
# from models.recommender import recommend_products 

# --- Configuration ---
BASE_DIR = os.path.dirname(__file__)
DB_PATH = os.path.join(BASE_DIR, 'products.db')

app = Flask(__name__, static_folder='static', template_folder='templates')
app.secret_key = os.environ.get('SMARTCART_SECRET', 'change_this_secret')

# 💡 CHANGE 1: Set the session to expire after 15 minutes of inactivity
app.config['PERMANENT_SESSION_LIFETIME'] = datetime.timedelta(minutes=15) 

ADMIN_USERNAME = os.environ.get('SMARTCART_ADMIN_USER', 'admin')
ADMIN_PASSWORD_HASH = os.environ.get('SMARTCART_ADMIN_PW_HASH') or generate_password_hash('password')

# --- Database Setup ---
def get_db():
    if '_database' not in g:
        g._database = sqlite3.connect(DB_PATH)
        g._database.row_factory = sqlite3.Row
    return g._database

@app.teardown_appcontext
def close_connection(exception=None):
    db = g.pop('_database', None)
    if db is not None:
        db.close()

def init_db():
    if not os.path.exists(DB_PATH):
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute('''
            CREATE TABLE products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                barcode TEXT UNIQUE,
                name TEXT NOT NULL,
                price REAL NOT NULL,
                category TEXT DEFAULT ''
            )
        ''')
        sample = [
            ('8901234567890', 'Dove Soap', 45.0, 'toiletries'),
            ('8900987654321', 'Colgate Toothpaste', 110.0, 'toiletries'),
            ('123456789012', 'Cadbury Chocolate', 25.5, 'snacks'),
            ('4005808401347', 'Nivea Body Lotion', 300.0, 'skincare'),
            ('7622210747477', 'Oreo Cookies', 40.0, 'snacks'),
        ]
        c.executemany('INSERT INTO products (barcode, name, price, category) VALUES (?, ?, ?, ?)', sample)
        conn.commit()
        conn.close()
        print('DB created with sample data')

# --- Authentication Decorator ---
def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get('admin_logged_in'):
            return redirect(url_for('login', next=request.path))
        return f(*args, **kwargs)
    return decorated

# --- Routes ---
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    error = None
    if request.method == 'POST':
        user = request.form.get('username','').strip()
        pw = request.form.get('password','')
        if user == ADMIN_USERNAME and check_password_hash(ADMIN_PASSWORD_HASH, pw):
            # 💡 CHANGE 2: Make the session permanent to activate the lifetime timeout
            session.permanent = True  
            session['admin_logged_in'] = True
            flash('Logged in as admin', 'success')
            return redirect(request.args.get('next') or url_for('admin'))
        error = 'Invalid credentials'
    return render_template('login.html', error=error)

@app.route('/logout')
def logout():
    # It is sufficient to pop the key, or use session.clear() to remove all session data
    session.pop('admin_logged_in', None)
    flash('Logged out', 'info')
    return redirect(url_for('index'))

# --- Admin Routes ---
@app.route('/admin')
@login_required
def admin():
    db = get_db()
    rows = db.execute('SELECT * FROM products ORDER BY id DESC').fetchall()
    return render_template('admin.html', products=rows)

@app.route('/add', methods=['GET', 'POST'])
@login_required
def add_product():
    if request.method == 'POST':
        barcode = request.form.get('barcode','').strip()
        name = request.form.get('name','').strip()
        price = request.form.get('price','').strip()
        category = request.form.get('category','').strip()

        if not barcode or not name or not price:
            return render_template('add_product.html', error='All fields required', form=request.form)

        try:
            price_f = float(price)
        except ValueError:
            return render_template('add_product.html', error='Price must be a number', form=request.form)

        db = get_db()
        try:
            db.execute('INSERT INTO products (barcode, name, price, category) VALUES (?, ?, ?, ?)',
                       (barcode, name, price_f, category))
            db.commit()
            flash('Product added', 'success')
            return redirect(url_for('admin'))
        except sqlite3.IntegrityError:
            return render_template('add_product.html', error='Barcode already exists', form=request.form)

    return render_template('add_product.html', form={})

@app.route('/edit/<barcode>', methods=['GET', 'POST'])
@login_required
def edit_product(barcode):
    db = get_db()
    cur = db.execute('SELECT * FROM products WHERE barcode = ?', (barcode,))
    row = cur.fetchone()

    if not row:
        flash('Product not found.', 'error')
        return redirect(url_for('admin'))

    if request.method == 'POST':
        name = request.form.get('name','').strip()
        price = request.form.get('price','').strip()
        category = request.form.get('category','').strip()

        try:
            price_f = float(price)
        except ValueError:
            return render_template('edit_product.html', error='Price must be a number', product=row)

        db.execute('UPDATE products SET name=?, price=?, category=? WHERE barcode = ?',
                   (name, price_f, category, barcode))
        db.commit()
        flash('Product updated', 'success')
        return redirect(url_for('admin'))

    return render_template('edit_product.html', product=row)

@app.route('/delete/<barcode>', methods=['POST'])
@login_required
def delete_product(barcode):
    db = get_db()
    db.execute('DELETE FROM products WHERE barcode = ?', (barcode,))
    db.commit()
    flash('Product deleted', 'info')
    return redirect(url_for('admin'))

@app.route('/shop')
def shop():
    return render_template('shop.html')

@app.route('/scanner')
def scanner():
    return render_template('scanner.html')

@app.route('/cart')
def cart_page():
    return render_template('cart.html')

# --- API Routes ---

@app.route('/api/products')
def api_products():
    db = get_db()
    rows = db.execute('SELECT barcode, name, price, category FROM products ORDER BY id DESC').fetchall()
    return jsonify([dict(r) for r in rows])

@app.route('/scan', methods=['POST'])
def scan_lookup():
    data = request.get_json() or {}
    barcode = (data.get('barcode') or '').strip()

    if not barcode:
        return jsonify({'ok': False, 'error': 'No barcode supplied'}), 400

    db = get_db()
    cur = db.execute('SELECT barcode, name, price, category FROM products WHERE barcode = ?', (barcode,))
    row = cur.fetchone()

    if row:
        # Found product → return normally
        return jsonify({'ok': True, 'product': dict(row)})

    # Product NOT FOUND → auto-add it
    default_name = f"Unknown Product ({barcode})"
    default_price = 0.0
    db.execute('INSERT INTO products (barcode, name, price, category) VALUES (?, ?, ?, ?)',
               (barcode, default_name, default_price, 'unknown'))
    db.commit()

    new_product = {
        'barcode': barcode,
        'name': default_name,
        'price': default_price,
        'category': 'unknown'
    }

    return jsonify({'ok': True, 'product': new_product, 'auto_added': True})

@app.route('/recommend', methods=['POST'])
def recommend():
    # Note: Requires a working recommend_products function from models.recommender
    data = request.get_json() or {}
    name = (data.get('name') or '').strip()

    db = get_db()
    rows = db.execute('SELECT barcode, name, price, category FROM products').fetchall()
    products = [dict(r) for r in rows]

    # recs = recommend_products(name, products) # Uncomment when recommender is set up
    recs = [] # Placeholder if recommender is not available
    return jsonify({'ok': True, 'recs': recs})

@app.route('/checkout', methods=['POST'])
def checkout():
    data = request.get_json() or {}
    cart = data.get('cart') or []

    if not cart:
        return jsonify({'ok': False, 'error': 'Cart empty'}), 400

    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)

    p.setFont('Helvetica-Bold', 14)
    p.drawString(40, 750, 'SmartCart Receipt')

    p.setFont('Helvetica', 10)
    now = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    p.drawString(40, 735, f'Date: {now}')

    y = 710
    total = 0.0

    p.drawString(40, y, 'Qty  Name                                           Price')
    y -= 15

    for item in cart:
        name = item.get('name','')[:28].ljust(28)
        price = float(item.get('price',0))

        p.drawString(40, y, f'1    {name}  ₹{price:0.2f}')
        y -= 15
        total += price

        if y < 60:
            p.showPage()
            y = 750
            p.drawString(40, y, 'Qty  Name                                           Price')
            y -= 15

    p.setFont('Helvetica-Bold', 12)
    p.drawString(40, max(60, y-10), f'TOTAL: ₹{total:0.2f}')

    p.showPage()
    p.save()
    buffer.seek(0)

    return send_file(buffer, as_attachment=True, download_name='receipt.pdf', mimetype='application/pdf')

if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)
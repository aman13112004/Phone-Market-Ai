from difflib import get_close_matches

def recommend_products(name, products, n=4):
    if not name:
        return sorted(products, key=lambda p: p.get('price', 0))[:n]
    names = [p['name'] for p in products]
    matches = get_close_matches(name, names, n=n, cutoff=0.4)
    recs = [p for p in products if p['name'] in matches]
    if len(recs) < n:
        others = [p for p in products if p['name'] not in matches]
        others_sorted = sorted(others, key=lambda p: p.get('price', 0))
        recs += others_sorted[:(n - len(recs))]
    return recs

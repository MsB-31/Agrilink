"""Test de bout en bout (navigateur réel) : nécessite le back-end sur :8000, le front-end sur :5173,
les données de démonstration (python manage.py seed_demo) et Playwright (pip install playwright && playwright install chromium).
Lancer : python e2e/smoke_test.py   (voir README, section Tests)
"""
import json, re, sys, urllib.request
from playwright.sync_api import sync_playwright, expect

WEB, API = "http://localhost:5173", "http://localhost:8000/api"
PWD = "Agrilink123!"
results = []
def ok(name, cond=True, detail=""):
    results.append((name, bool(cond), detail)); print(("PASS" if cond else "FAIL"), name, detail)

def login(page, email):
    page.evaluate("localStorage.clear()")
    page.goto(f"{WEB}/connexion")
    page.fill("#email", email); page.fill("#password", PWD)
    page.click("form button:has-text('Se connecter')")
    page.wait_for_url(re.compile(r".*/(acheteur|agriculteur|transporteur|administration)$"), timeout=8000)

with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1280, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "favicon" not in m.text else None)

    # 1. Catalogue public
    page.goto(f"{WEB}/catalogue"); page.wait_for_selector("article")
    n = page.locator("article").count(); ok("catalogue public affiche les produits", n == 6, f"{n} cartes")
    page.fill("#q", "tomates"); page.wait_for_timeout(900)
    ok("recherche filtre le catalogue", page.locator("article").count() == 1)
    ok("image de repli locale (WebP) chargée", page.locator("article img").first.get_attribute("src").endswith("tomates.webp"))

    # 2. Rôles : acheteur ne peut pas publier
    login(page, "alain@agrilink.test")
    page.goto(f"{WEB}/publier-produit"); page.wait_for_selector("text=Accès réservé"); ok("acheteur bloqué sur /publier-produit", True)

    # 3. Parcours d'achat
    page.goto(f"{WEB}/produit/1"); page.wait_for_selector("text=Ajouter au panier")
    page.click("text=Ajouter au panier"); page.wait_for_url("**/panier")
    ok("panier contient le produit", page.get_by_text("Tomates fraîches").first.is_visible())
    page.click("text=Continuer vers la livraison"); page.wait_for_url("**/commande")
    page.fill("#rec", "Alain Mbarga"); page.fill("#city", "Douala"); page.fill("#dist", "Bonabéri")
    page.wait_for_selector("#veh option >> nth=1", state="attached")
    jean = page.locator("#veh option", has_text="Jean Essomba").first.get_attribute("value")
    page.select_option("#veh", value=jean)
    page.click("text=Continuer vers le paiement"); page.wait_for_url("**/paiement")
    # paiement refusé (numéro finissant par 0000) puis réessai
    page.fill("#momo", "670000000"); page.click("button:has-text('Simuler le paiement')")
    page.wait_for_selector("[role=alert]"); ok("paiement refusé affiche l'erreur", "refusé" in page.locator("[role=alert]").first.inner_text())
    page.fill("#momo", "670123456"); page.click("button:has-text('Simuler le paiement')")
    page.wait_for_url(re.compile(r".*/suivi/\d+"), timeout=8000)
    oid = re.search(r"/suivi/(\d+)", page.url).group(1)
    page.wait_for_selector("text=Paiement reçu"); ok("paiement réussi : commande en séquestre", True, f"commande {oid}")

    # 4. Agriculteur accepte
    login(page, "marie@agrilink.test"); page.goto(f"{WEB}/suivi/{oid}")
    page.click("text=Accepter la commande"); page.wait_for_selector("text=Commande acceptée")
    ok("agriculteur accepte", True)
    # 5. Transporteur
    login(page, "jean@agrilink.test"); page.goto(f"{WEB}/suivi/{oid}")
    page.click("text=Prendre en charge la marchandise"); page.click("text=Déclarer la livraison")
    page.wait_for_selector("text=Livraison déclarée", timeout=6000)
    ok("transporteur prend en charge et livre", True)
    # 6. Acheteur confirme + messagerie
    login(page, "alain@agrilink.test"); page.goto(f"{WEB}/suivi/{oid}")
    page.click("text=Contacter les participants"); page.wait_for_url(re.compile(r".*/messages\?c=\d+"))
    page.fill("input[aria-label='Votre message']", "Bonjour, bien reçu !"); page.click("button:has-text('Envoyer')")
    page.wait_for_selector("text=Bonjour, bien reçu !"); ok("messagerie : message envoyé et affiché", True)
    page.goto(f"{WEB}/suivi/{oid}"); page.click("text=Confirmer la réception"); page.wait_for_selector("text=Commande terminée")
    ok("acheteur confirme : fonds libérés", page.get_by_text("Fonds libérés").first.is_visible())
    # 7. Soldes
    login(page, "marie@agrilink.test"); page.wait_for_selector("text=Solde disponible")
    txt = page.locator("text=Solde disponible").locator("xpath=../..").inner_text()
    ok("solde de l'agriculteur crédité", re.search(r"\d", txt.replace("Solde disponible","")) and "0\n" not in txt.split("Solde disponible")[1][:5], txt.replace("\n"," | "))

    # 8. Publication d'un produit avec photo
    page.goto(f"{WEB}/publier-produit"); page.wait_for_selector("#name")
    page.fill("#name", "Maïs frais E2E"); page.select_option("#category", index=1)
    page.fill("#price", "400"); page.fill("#stock", "200"); page.fill("#min_quantity", "10"); page.fill("#city", "Foumbot")
    page.set_input_files("input[type=file]", "/tmp/photo_test.jpg")
    page.wait_for_selector("img[alt='Aperçu 1']")
    size_txt = page.locator("img[alt='Aperçu 1'] + button + span").inner_text()
    ok("photo compressée avant envoi", int(size_txt.split()[0]) < 100, size_txt)
    page.click("button:has-text('Publier le produit')"); page.wait_for_url("**/agriculteur", timeout=10000)
    page.wait_for_selector("text=Maïs frais E2E")
    prods = json.loads(urllib.request.urlopen(f"{API}/products?search=E2E").read())
    imgs = prods["results"][0]["images"]
    ok("photo produit enregistrée côté serveur (WebP)", len(imgs) == 1 and imgs[0]["image"].endswith(".webp"), imgs[0]["image"] if imgs else "")

    # 9. Publication d'un véhicule avec photo
    login(page, "jean@agrilink.test"); page.goto(f"{WEB}/publier-vehicule"); page.wait_for_selector("#capacity_kg")
    page.select_option("#type", "TRICYCLE"); page.fill("#capacity_kg", "400"); page.fill("#zone", "Douala E2E"); page.fill("#base_price", "6000")
    page.set_input_files("input[type=file]", ["/tmp/photo_test.jpg", "/tmp/photo_test.jpg"])
    page.wait_for_selector("img[alt='Aperçu 2']")
    page.click("button:has-text('Publier le véhicule')"); page.wait_for_url("**/transporteur", timeout=10000)
    veh = json.loads(urllib.request.urlopen(f"{API}/vehicles?zone=E2E").read())["results"][0]
    ok("photos véhicule du transporteur enregistrées", len(veh["images"]) == 2, f"{len(veh['images'])} photos")
    page.goto(f"{WEB}/transport"); page.wait_for_selector("text=Douala E2E")
    ok("véhicule visible dans l'offre de transport avec sa photo", page.locator("img[src*='/media/vehicles/']").count() >= 1)

    # 10. Administration
    login(page, "admin@agrilink.test"); page.wait_for_selector("text=Un marché de confiance")
    ok("espace administration accessible à l'admin", True)
    login(page, "fatou@agrilink.test"); page.goto(f"{WEB}/administration"); page.wait_for_selector("text=Accès réservé"); ok("acheteur bloqué sur /administration", True)

    # 11. Inscription transporteur depuis l'interface
    page.evaluate("localStorage.clear()"); page.goto(f"{WEB}/inscription/transporteur")
    page.fill("#full_name", "Nouveau Transp"); page.fill("#phone", "237655000111"); page.fill("#email", "nouveau@test.cm"); page.fill("#password", "Un-Mot-De-Passe-9")
    page.fill("#coverage_zone", "Ouest"); page.check("input[type=checkbox]"); page.click("button:has-text('Créer mon compte')")
    page.wait_for_url("**/transporteur", timeout=8000); ok("inscription transporteur depuis l'interface", True)

    page.screenshot(path="/tmp/e2e_last.png")
    unexpected=[e for e in errors if "status of 400" not in e]; ok("aucune erreur JavaScript inattendue (hors refus de paiement simulé)", not unexpected and len(errors)<=1, "; ".join(errors[:3]))
    b.close()

failed = [r for r in results if not r[1]]
print(f"\n{len(results)-len(failed)}/{len(results)} vérifications réussies")
sys.exit(1 if failed else 0)

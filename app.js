// Globalna varijabla za grafikon kako bismo ga mogli uništiti i ponovno iscrtati pri promjeni podataka
let mojGrafikon = null;

// Pokreni učitavanje podataka čim se stranica učita
document.addEventListener("DOMContentLoaded", () => {
    ucitajMotocikle();
    ucitajStatistiku();

    // Slušaj slanje forme (i za dodavanje i za ažuriranje)
    document.getElementById("moto-forma").addEventListener("submit", spremiPodatke);
});

// 1. DOHVAĆANJE I FILTRIRANJE (GET)
async function ucitajMotocikle() {
    const marka = document.getElementById("filter-marka").value;
    const minCijena = document.getElementById("filter-min-cijena").value;
    const maxCijena = document.getElementById("filter-max-cijena").value;
    const dostupnost = document.getElementById("filter-dostupnost").value;

    // Kreiranje Query parametara za backend
    let url = '/api/motocikli?';
    if (marka) url += `marka=${marka}&`;
    if (minCijena) url += `min_cijena=${minCijena}&`;
    if (maxCijena) url += `max_cijena=${maxCijena}&`;
    if (dostupnost) url += `dostupnost=${dostupnost}`;

    const odgovor = await fetch(url);
    const motocikli = await odgovor.json();

    const tablica = document.getElementById("motocikli-tablica");
    tablica.innerHTML = "";

    if (motocikli.length === 0) {
        tablica.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-3">Nema pronađenih motocikala.</td></tr>`;
        return;
    }

    motocikli.forEach(m => {
        const badgeKlasa = m.dostupnost === "Dostupno" ? "bg-success" : "bg-danger";
        tablica.innerHTML += `
            <tr>
                <td>${m.id}</td>
                <td><strong>${m.marka}</strong></td>
                <td>${m.model}</td>
                <td>${m.cijena} €</td>
                <td><span class="badge ${badgeKlasa}">${m.dostupnost}</span></td>
                <td class="text-end">
                    <button class="btn btn-sm btn-warning me-1" onclick="popuniFormuZaUredivanje(${JSON.stringify(m).replace(/"/g, '&quot;')})">Uredi</button>
                    <button class="btn btn-sm btn-danger" onclick="obrisiMotocikl(${m.id})">Obriši</button>
                </td>
            </tr>
        `;
    });
}

// 2. DODAVANJE I AŽURIRANJE (POST / PUT)
async function spremiPodatke(e) {
    e.preventDefault();

    const id = document.getElementById("moto-id").value;
    const marka = document.getElementById("marka").value;
    const model = document.getElementById("model").value;
    const cijena = parseInt(document.getElementById("cijena").value);
    const dostupnost = document.getElementById("dostupnost").value;

    const motoPodaci = { marka, model, cijena, dostupnost };

    let url = '/api/motocikli';
    let metoda = 'POST';

    // Ako ID postoji, radimo ažuriranje (PUT) umjesto dodavanja (POST)
    if (id) {
        url = `/api/motocikli/${id}`;
        metoda = 'PUT';
    }

    const odgovor = await fetch(url, {
        method: metoda,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(motoPodaci)
    });

    if (odgovor.ok) {
        ponistiFormu();
        ucitajMotocikle();
        ucitajStatistiku(); // Osvježi grafikon
    } else {
        alert("Dogodila se pogreška prilikom spremanja.");
    }
}

// 3. BRISANJE (DELETE)
async function obrisiMotocikl(id) {
    if (confirm("Jeste li sigurni da želite obrisati ovaj motocikl?")) {
        const odgovor = await fetch(`/api/motocikli/${id}`, { method: 'DELETE' });
        if (odgovor.ok) {
            ucitajMotocikle();
            ucitajStatistiku(); // Osvježi grafikon
        }
    }
}

// Pomoćna funkcija za postavljanje forme u mod za uređivanje
function popuniFormuZaUredivanje(m) {
    document.getElementById("forma-naslov").innerText = "Uredi Motocikl (ID: " + m.id + ")";
    document.getElementById("moto-id").value = m.id;
    document.getElementById("marka").value = m.marka;
    document.getElementById("model").value = m.model;
    document.getElementById("cijena").value = m.cijena;
    document.getElementById("dostupnost").value = m.dostupnost;

    document.getElementById("btn-spremi").innerText = "Ažuriraj";
    document.getElementById("btn-odustani").classList.remove("d-none");
}

function ponistiFormu() {
    document.getElementById("forma-naslov").innerText = "Dodaj Motocikl";
    document.getElementById("moto-id").value = "";
    document.getElementById("moto-forma").reset();

    document.getElementById("btn-spremi").innerText = "Spremi";
    document.getElementById("btn-odustani").classList.add("d-none");
}

function ocistiFiltere() {
    document.getElementById("filter-marka").value = "";
    document.getElementById("filter-min-cijena").value = "";
    document.getElementById("filter-max-cijena").value = "";
    document.getElementById("filter-dostupnost").value = "";
    ucitajMotocikle();
}

// 4. VIZUALIZACIJA (Dohvaćanje statistike i crtanje Chart.js-a)
async function ucitajStatistiku() {
    const odgovor = await fetch('/api/statistika');
    const statistika = await odgovor.json();

    const ctx = document.getElementById('statistikaGrafikon').getContext('2d');

    // Ako grafikon već postoji, uništi ga prije ponovnog iscrtavanja (sprječava bugove pri prelasku mišem)
    if (mojGrafikon) {
        mojGrafikon.destroy();
    }

    mojGrafikon = new Chart(ctx, {
        type: 'pie', // Kružni grafikon
        data: {
            labels: ['Dostupno', 'Nedostupno'],
            datasets: [{
                data: [statistika.dostupno, statistika.nedostupno],
                backgroundColor: ['#28a745', '#dc3545'], // Zelena i Crvena
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                }
            }
        }
    });
}
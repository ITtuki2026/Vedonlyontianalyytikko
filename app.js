import { calculateMatchStats, calculateKelly } from './math.js';

let currentBetData = null;

// Odotetaan, että HTML on latautunut ennen kuin yhdistetään napit funktioihin
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('calcBtn').addEventListener('click', analyzeMatch);
    document.getElementById('saveBtn').addEventListener('click', saveBet);
    loadBets();
});

function analyzeMatch() {
    const matchName = document.getElementById('matchName').value || "Tuntematon ottelu";
    const homeXG = parseFloat(document.getElementById('homeXG').value);
    const awayXG = parseFloat(document.getElementById('awayXG').value);
    const offeredOdds = parseFloat(document.getElementById('bookieOdds').value);

    // 1. Kutsutaan math.js:n päämoottoria
    const stats = calculateMatchStats(homeXG, awayXG);

    // 2. Päivitetään 1X2 -tulokset näytölle
    updateStatUI('prob1', 'trueOdds1', stats.homeWin);
    updateStatUI('probX', 'trueOddsX', stats.draw);
    updateStatUI('prob2', 'trueOdds2', stats.awayWin);

    // 3. Päivitetään Over/Under ja BTTS -tulokset näytölle
    updateStatUI('probO25', 'trueO25', stats.over25);
    updateStatUI('probU25', 'trueU25', stats.under25);
    updateStatUI('probBttsY', 'trueBttsY', stats.bttsYes);
    updateStatUI('probBttsN', 'trueBttsN', stats.bttsNo);

    // 4. Analysoidaan kotivoiton odotusarvo (EV) ja lasketaan panossuositus
    const ev = stats.homeWin * offeredOdds;
    const valueResult = document.getElementById('valueResult');
    const saveBtn = document.getElementById('saveBtn');

    if (ev > 1) {
        // Käytetään puolikaista Kellyä (0.5) kassanhallinnan riskien minimoimiseksi
        const kellyRec = calculateKelly(stats.homeWin, offeredOdds, 0.5);
        
        valueResult.className = 'value-bet';
        valueResult.innerHTML = `<strong>PELIKOHDE (Ylikerroin)</strong><br>
                                 Odotusarvo (EV): ${ev.toFixed(2)}<br>
                                 Suositeltu panos (1/2 Kelly): ${kellyRec.toFixed(2)} % pelikassasta.`;
        saveBtn.style.display = 'block';
        
        currentBetData = {
            id: Date.now(),
            match: matchName,
            odds: offeredOdds,
            ev: ev.toFixed(2),
            stake: kellyRec.toFixed(2)
        };
    } else {
        valueResult.className = 'no-value';
        valueResult.innerHTML = `<strong>Ei pelattavaa (Alikerroin)</strong><br>
                                 Odotusarvo (EV): ${ev.toFixed(2)}<br>
                                 Tarjottu kerroin ei riitä kattamaan riskiä.`;
        saveBtn.style.display = 'none';
        currentBetData = null;
    }

    document.getElementById('results').style.display = 'block';
}

// Apufunktio, joka siivoaa koodia (Clean Code)
function updateStatUI(probId, oddsId, probability) {
    document.getElementById(probId).innerText = (probability * 100).toFixed(1);
    document.getElementById(oddsId).innerText = (1 / probability).toFixed(2);
}

// Tietokantaoperaatiot (LocalStorage)
function saveBet() {
    if (!currentBetData) return;
    let bets = JSON.parse(localStorage.getItem('proBets')) || [];
    bets.push(currentBetData);
    localStorage.setItem('proBets', JSON.stringify(bets));
    document.getElementById('saveBtn').style.display = 'none';
    loadBets();
}

function loadBets() {
    const tbody = document.getElementById('betsBody');
    if (!tbody) return;
    tbody.innerHTML = '';
    let bets = JSON.parse(localStorage.getItem('proBets')) || [];
    
    bets.forEach(bet => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${bet.match}</td>
            <td>${bet.odds}</td>
            <td>${bet.ev}</td>
            <td>${bet.stake} %</td>
            <td><button class="delete-btn" data-id="${bet.id}">Poista</button></td>
        `;
        tbody.appendChild(tr);
    });

    // Liitetään poistonappeihin kuuntelijat dynaamisesti
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            deleteBet(parseInt(e.target.getAttribute('data-id')));
        });
    });
}

function deleteBet(id) {
    let bets = JSON.parse(localStorage.getItem('proBets')) || [];
    bets = bets.filter(bet => bet.id !== id);
    localStorage.setItem('proBets', JSON.stringify(bets));
    loadBets();
}

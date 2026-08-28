// Matemaattinen apufunktio: Kertoma (n!)
export function factorial(n) {
    if (n === 0 || n === 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) {
        result *= i;
    }
    return result;
}

// Perus Poissonin jakauma
export function poisson(k, lambda) {
    return (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial(k);
}

// Dixon-Coles -korjauskerroin (rho on tyypillisesti esim. jalkapallossa -0.15)
// Korjaa Poissonin vinoumaa ja tekee matalien maalimäärien (0-0, 1-1) tasapeleistä todennäköisempiä
export function dixonColesAdjustment(homeGoals, awayGoals, homeXG, awayXG, rho) {
    if (homeGoals === 0 && awayGoals === 0) return 1 - (homeXG * awayXG * rho);
    if (homeGoals === 0 && awayGoals === 1) return 1 + (homeXG * rho);
    if (homeGoals === 1 && awayGoals === 0) return 1 + (awayXG * rho);
    if (homeGoals === 1 && awayGoals === 1) return 1 - rho;
    return 1;
}

// Kellyn kaava panoskoon optimointiin (palauttaa suositellun %-osuuden pelikassasta)
// fraction = 0.5 (Puolikas Kelly) on ammattilaisten suosima riskienhallintakeino
export function calculateKelly(prob, odds, fraction = 0.5) {
    const p = prob;
    const q = 1 - p;
    const b = odds - 1;
    const kellyPct = ((p * b) - q) / b;
    return kellyPct > 0 ? (kellyPct * fraction) * 100 : 0;
}

// Päämoottori ottelun kaikkien todennäköisyyksien laskentaan
export function calculateMatchStats(homeXG, awayXG, rho = -0.15) {
    let stats = {
        homeWin: 0,
        draw: 0,
        awayWin: 0,
        over25: 0,
        under25: 0,
        bttsYes: 0,
        bttsNo: 0
    };

    // Simuloidaan tulokset 8 maaliin asti (yli 8 maalin todennäköisyys on marginaalinen)
    for (let i = 0; i <= 8; i++) {
        for (let j = 0; j <= 8; j++) {
            
            // Lasketaan todennäköisyys Poissonilla ja Dixon-Coles -korjauksella
            let baseProb = poisson(i, homeXG) * poisson(j, awayXG);
            let adjustment = dixonColesAdjustment(i, j, homeXG, awayXG, rho);
            let prob = baseProb * adjustment;

            // 1X2 -markkina
            if (i > j) stats.homeWin += prob;
            else if (i === j) stats.draw += prob;
            else stats.awayWin += prob;

            // Yli / Alle 2.5 maalia
            if ((i + j) > 2.5) stats.over25 += prob;
            else stats.under25 += prob;

            // Molemmat tekevät maalin (BTTS)
            if (i > 0 && j > 0) stats.bttsYes += prob;
            else stats.bttsNo += prob;
        }
    }

    return stats;
}

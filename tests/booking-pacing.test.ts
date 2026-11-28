import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import type { DashboardData } from '../types';
import { parseCSV } from '../utils/csvParser';
import { processData } from '../utils/dataProcessing';
import { parsePacingDate } from '../utils/pacingDates';

async function loadHospitableCSV(name: string) {
    const contents = await readFile(`tests/fixtures/${name}.csv`, 'utf8');
    return parseCSV(new File([contents], `${name}.csv`), 'hospitable');
}

function assertMonth(
    data: DashboardData,
    monthIndex: number,
    expected: {
        current: { nights: number; capacity: number; revenue: number };
        previous: { nights: number; capacity: number; revenue: number };
        pace: number;
    }
) {
    const month = data.monthly[monthIndex];

    // The dashboard exposes occupancy and ADR. Recover booked nights from revenue / ADR.
    assert.equal(month.adr2026 > 0 ? month.revenue2026 / month.adr2026 : 0, expected.current.nights, 'current nights');
    assert.equal(month.adr2025 > 0 ? month.revenue2025 / month.adr2025 : 0, expected.previous.nights, 'previous nights');
    assert.equal(month.occupancy2026, (expected.current.nights / expected.current.capacity) * 100, 'current occupancy');
    assert.equal(month.occupancy2025, (expected.previous.nights / expected.previous.capacity) * 100, 'previous occupancy');
    assert.equal(month.revenue2026, expected.current.revenue, 'current revenue');
    assert.equal(month.revenue2025, expected.previous.revenue, 'previous revenue');
    assert.equal(month.deltaRevenue, expected.pace, 'STLY revenue delta');
}

test('March excludes late bookings and cancelled Hospitable rows in both years', async () => {
    const { reservations, cancelledCount } = await loadHospitableCSV('stly');
    assert.equal(cancelledCount, 2);
    assert.equal(reservations.length, 4);

    const data = processData(reservations, parsePacingDate('2026-01-15'), 'Synthetic A');
    assertMonth(data, 2, {
        current: { nights: 3, capacity: 31, revenue: 300 },
        previous: { nights: 2, capacity: 31, revenue: 200 },
        pace: 50
    });
    assert.equal(data.pacing[2].cumulative2026, 300);
    assert.equal(data.pacing[2].cumulative2025, 200);
});

test('the comparison day includes bookings through its last millisecond in both years', async () => {
    const { reservations } = await loadHospitableCSV('cutoff-timestamps');
    const data = processData(reservations, parsePacingDate('2026-01-15'), 'Synthetic A');
    assertMonth(data, 2, {
        current: { nights: 3, capacity: 31, revenue: 300 },
        previous: { nights: 2, capacity: 31, revenue: 200 },
        pace: 50
    });
});

test('cross-month stays are currently attributed to the check-in month', async () => {
    const { reservations } = await loadHospitableCSV('cross-month');
    const data = processData(reservations, parsePacingDate('2026-01-15'), 'Synthetic A');
    assertMonth(data, 2, {
        current: { nights: 4, capacity: 31, revenue: 400 },
        previous: { nights: 2, capacity: 31, revenue: 200 },
        pace: 100
    });
    assertMonth(data, 3, {
        current: { nights: 0, capacity: 30, revenue: 0 },
        previous: { nights: 0, capacity: 30, revenue: 0 },
        pace: 0
    });
});

test('identical imported rows currently both contribute when the mapping has no reservation ID', async () => {
    const { reservations } = await loadHospitableCSV('repeated-rows');
    assert.equal(reservations.length, 3);
    const data = processData(reservations, parsePacingDate('2026-01-15'), 'Synthetic A');
    assertMonth(data, 2, {
        current: { nights: 4, capacity: 31, revenue: 400 },
        previous: { nights: 2, capacity: 31, revenue: 200 },
        pace: 100
    });
});

test('each February uses its own calendar capacity across a leap year', async () => {
    const { reservations } = await loadHospitableCSV('leap-february');
    const data = processData(reservations, parsePacingDate('2024-01-15'), 'Synthetic A');
    assertMonth(data, 1, {
        current: { nights: 2, capacity: 29, revenue: 200 },
        previous: { nights: 2, capacity: 28, revenue: 200 },
        pace: 0
    });
});

test('the portfolio sums booked nights and keeps both imported listings in each March denominator', async () => {
    const { reservations } = await loadHospitableCSV('portfolio');
    const comparisonDate = parsePacingDate('2026-01-15');
    const listingB = processData(reservations, comparisonDate, 'Synthetic B');
    assertMonth(listingB, 2, {
        current: { nights: 2, capacity: 31, revenue: 240 },
        previous: { nights: 0, capacity: 31, revenue: 0 },
        pace: 0
    });

    const portfolio = processData(reservations, comparisonDate, 'All Listings');
    assert.deepEqual(portfolio.listings, ['Synthetic A', 'Synthetic B']);
    assertMonth(portfolio, 2, {
        current: { nights: 5, capacity: 62, revenue: 540 },
        previous: { nights: 2, capacity: 62, revenue: 200 },
        pace: 170
    });
    assert.equal(portfolio.pacing[2].cumulative2026, 540);
    assert.equal(portfolio.pacing[2].cumulative2025, 200);
});

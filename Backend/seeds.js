import {
    getDb,
    ensureMaterialsSchema
} from './db.js';

function getExactDefaultBom() {
    return [
        {
            key: 'MODULES',
            name: 'MODULES',
            category: 'Panel',
            price: 13920,
            gstPercent: 5,
            options: [{ name: 'WAAREE TOPCON (DCR) 580W', price: 13920 }],
            qty: 6
        },
        {
            key: 'INVERTERS',
            name: 'INVERTERS',
            category: 'Inverter',
            price: 28781,
            gstPercent: 5,
            options: [{ name: 'LUMINOUS TIE INVERTER 5KW', price: 28781 }],
            qty: 1
        },
        {
            key: 'SOLAR_STRUCTURE_IN_KW',
            name: 'SOLAR STRUCTURE IN (KW)',
            category: 'Structure',
            price: 3000,
            gstPercent: 18,
            options: [{ name: '3', price: 3000 }],
            qty: 3
        },
        {
            key: 'AC_CABLE',
            name: 'AC CABLE',
            category: 'BOS',
            price: 94.27,
            gstPercent: 18,
            options: [{ name: 'HAVELLS 4SQMM', price: 94.27 }],
            qty: 25
        },
        {
            key: 'DC_CABLE',
            name: 'DC CABLE',
            category: 'BOS',
            price: 41,
            gstPercent: 18,
            options: [{ name: 'HAVELLS 4SQMM', price: 41 }],
            qty: 50
        },
        {
            key: 'EARTHING_CABLE',
            name: 'EARTHING CABLE',
            category: 'BOS',
            price: 139,
            gstPercent: 18,
            options: [{ name: 'HAVELLS 10MM SINGLE CORE (COPPER)', price: 139 }],
            qty: 100
        },
        {
            key: 'ACDB_DCDB',
            name: 'ACDB BOX + DCDB BOX',
            category: 'Protection',
            price: 2200,
            gstPercent: 18,
            options: [{ name: 'SINGLE PHASE', price: 2200 }],
            qty: 1
        },
        {
            key: 'CONDUTE',
            name: 'CONDUTE',
            category: 'BOS',
            price: 152.5,
            gstPercent: 18,
            options: [{ name: '25MM 10FT', price: 152.5 }],
            qty: 20
        },
        {
            key: 'EARTHING_ROD_CHEMICAL',
            name: 'EARTHING ROD + CHEMICAL',
            category: 'BOS',
            price: 950,
            gstPercent: 18,
            options: [{ name: '2 MTR ROD + 25KG BAG', price: 950 }],
            qty: 3
        },
        {
            key: 'LA',
            name: 'LA',
            category: 'Protection',
            price: 1100,
            gstPercent: 18,
            options: [{ name: '1 SET', price: 1100 }],
            qty: 1
        },
        {
            key: 'MISCELLINIOUS_ITEMS',
            name: 'MISCELLINIOUS ITEMS (CABLE TIE,GLAND,CABLE,TAG,LUGS)',
            category: 'BOS',
            price: 2000,
            gstPercent: 18,
            options: [{ name: '1 SET', price: 2000 }],
            qty: 1
        },
        {
            key: 'NET_METER',
            name: 'NET METER',
            category: 'Metering',
            price: 2500,
            gstPercent: 18,
            options: [{ name: 'SINGLE PHASE', price: 2500 }],
            qty: 1
        },
        {
            key: 'PIT_COVER',
            name: 'PIT COVER',
            category: 'Civil',
            price: 115,
            gstPercent: 18,
            options: [{ name: '1 SET', price: 115 }],
            qty: 3
        },
        {
            key: 'INC',
            name: 'INC',
            category: 'Documentation',
            price: 2500,
            gstPercent: 18,
            options: [{ name: '3', price: 2500 }],
            qty: 3
        },
        {
            key: 'UPCL',
            name: 'UPCL',
            category: 'Documentation',
            price: 3000,
            gstPercent: 0,
            options: [{ name: 'PAPER WORK CHARGES', price: 3000 }],
            qty: 1
        },
        {
            key: 'CIVIL_MATERIAL',
            name: 'CIVIL MATERIAL',
            category: 'Civil',
            price: 500,
            gstPercent: 0,
            options: [{ name: '3', price: 500 }],
            qty: 3
        },
        {
            key: 'TRANSPORT',
            name: 'TRANSPORT',
            category: 'Logistics',
            price: 1000,
            gstPercent: 0,
            options: [{ name: '3', price: 1000 }],
            qty: 3
        }
    ];
}

function getHybridDefaultBom() {
    return [
        {
            key: 'HYBRID_MODULES',
            name: 'MODULES',
            category: 'Hybrid-Panel',
            price: 13920,
            gstPercent: 5,
            options: [{ name: 'WAAREE TOPCON (DCR) 580W', price: 13920 }],
            qty: 6
        },
        {
            key: 'HYBRID_INVERTERS',
            name: 'INVERTERS',
            category: 'Hybrid-Inverter',
            price: 66500,
            gstPercent: 5,
            options: [
                { name: 'Deye 3kw 1phase hybrid', price: 66500 },
                { name: 'Deye 3.6kw 1phase hybrid', price: 73500 },
                { name: 'Deye 5kw 1p hybrid', price: 79000 },
                { name: 'Deye 6kw single phase', price: 85000 },
                { name: 'Deye 8kw single phase', price: 122000 },
                { name: 'Deye 10kw 3p hybrid', price: 167000 },
                { name: 'Deye 12kw 3p hybrid', price: 177500 },
                { name: 'Deya 5kw 3p hybrid', price: 147400 },
                { name: 'Deye 6kw 3p hybrid', price: 152600 },
                { name: 'Deye 8kw 3p hybrid', price: 156400 },
                { name: 'Deye 15kw 3p hybrid', price: 217100 },
                { name: 'Deye 20kw 3p hybrid', price: 288000 },
                { name: 'UTL 3KVA 24v 1PH HYBRID (5YEARS WTY)', price: 33690 },
                { name: 'UTL 3KVA 48v 1PH HYBRID (5YEARS WTY)', price: 33690 },
                { name: 'UTL 5KVA 48v 1PH HYBRID (5YEARS WTY)', price: 46990 },
                { name: 'UTL 5KVA 96v 1PH HYBRID (5YEARS WTY)', price: 50380 },
                { name: 'UTL 7.5KVA 96v 3PH HYBRID (5YEARS WTY)', price: 111100 },
                { name: 'UTL 10KVA 120v 3PH HYBRID (5YEARS WTY)', price: 145040 }
            ],
            qty: 1
        },
        {
            key: 'HYBRID_SOLAR_STRUCTURE',
            name: 'SOLAR STRUCTURE IN (KW)',
            category: 'Hybrid-Structure',
            price: 3000,
            gstPercent: 18,
            options: [{ name: '3', price: 3000 }],
            qty: 3
        },
        {
            key: 'HYBRID_AC_CABLE',
            name: 'AC CABLE',
            category: 'Hybrid-BOS',
            price: 94.27,
            gstPercent: 18,
            options: [{ name: 'HAVELLS 4SQMM', price: 94.27 }],
            qty: 25
        },
        {
            key: 'HYBRID_DC_CABLE',
            name: 'DC CABLE',
            category: 'Hybrid-BOS',
            price: 41,
            gstPercent: 18,
            options: [{ name: 'HAVELLS 4SQMM', price: 41 }],
            qty: 50
        },
        {
            key: 'HYBRID_EARTHING_CABLE',
            name: 'EARTHING CABLE',
            category: 'Hybrid-BOS',
            price: 18.8,
            gstPercent: 18,
            options: [{ name: 'PLAZA 16SQMM', price: 18.8 }],
            qty: 100
        },
        {
            key: 'HYBRID_BATTERY',
            name: 'BATTERY',
            category: 'Hybrid-Battery',
            price: 76000,
            gstPercent: 5,
            options: [
                { name: 'Deye 51.2V 10Years (LITHIUM)', price: 76000 },
                { name: 'Luminious 150Ah/ 3Years (Lead Acid)', price: 11526 },
                { name: 'Luminious 150Ah/ 5Years (Lead Acid)', price: 12554 },
                { name: 'Luminious 200Ah/ 5Years (Lead Acid)', price: 16311 },
                { name: 'UTL 150Ah/5Years (Lead Acid)', price: 9597 },
                { name: 'UTL 200Ah/5Years (Lead Acid)', price: 12096 },
                { name: 'UTL 250Ah/5Years (Lead Acid)', price: 14878.5 },
                { name: 'UTL 300Ah/5Years (Lead Acid)', price: 18711 },
                { name: 'UTL 48V 100Ah/5Years (LITHIUM)', price: 45000 },
                { name: 'UTL 96V 100Ah/5Years (LITHIUM)', price: 93000 },
                { name: 'UTL 120V 100Ah/5Years (LITHIUM)', price: 116000 }
            ],
            qty: 1
        },
        {
            key: 'HYBRID_ACDB_DCDB',
            name: 'ACDB BOX + DCDB BOX',
            category: 'Hybrid-Protection',
            price: 2200,
            gstPercent: 18,
            options: [{ name: 'SINGLE PHASE', price: 2200 }],
            qty: 1
        },
        {
            key: 'HYBRID_CONDUTE',
            name: 'CONDUTE',
            category: 'Hybrid-BOS',
            price: 152.5,
            gstPercent: 18,
            options: [{ name: '25MM 10FT', price: 152.5 }],
            qty: 20
        },
        {
            key: 'HYBRID_EARTHING_ROD',
            name: 'EARTHING ROD + CHEMICAL',
            category: 'Hybrid-BOS',
            price: 525,
            gstPercent: 18,
            options: [{ name: '2 MTR ROD + 25KG BAG', price: 525 }],
            qty: 3
        },
        {
            key: 'HYBRID_LA',
            name: 'LA',
            category: 'Hybrid-Protection',
            price: 1100,
            gstPercent: 18,
            options: [{ name: '1 SET', price: 1100 }],
            qty: 1
        },
        {
            key: 'HYBRID_MISC',
            name: 'MISCELLINIOUS ITEMS (CABLE TIE,GLAND,CABLE,TAG,LUGS)',
            category: 'Hybrid-BOS',
            price: 1000,
            gstPercent: 18,
            options: [{ name: '1 SET', price: 1000 }],
            qty: 1
        },
        {
            key: 'HYBRID_NET_METER',
            name: 'NET METER',
            category: 'Hybrid-Metering',
            price: 2500,
            gstPercent: 18,
            options: [{ name: 'SINGLE PHASE', price: 2500 }],
            qty: 1
        },
        {
            key: 'HYBRID_PIT_COVER',
            name: 'PIT COVER',
            category: 'Hybrid-Civil',
            price: 115,
            gstPercent: 18,
            options: [{ name: '1 SET', price: 115 }],
            qty: 3
        },
        {
            key: 'HYBRID_INC',
            name: 'INC',
            category: 'Hybrid-Documentation',
            price: 2500,
            gstPercent: 18,
            options: [{ name: '3', price: 2500 }],
            qty: 3
        },
        {
            key: 'HYBRID_UPCL',
            name: 'UPCL',
            category: 'Hybrid-Documentation',
            price: 3000,
            gstPercent: 0,
            options: [{ name: 'PAPER WORK CHARGES', price: 3000 }],
            qty: 1
        },
        {
            key: 'HYBRID_CIVIL_MATERIAL',
            name: 'CIVIL MATERIAL',
            category: 'Hybrid-Civil',
            price: 500,
            gstPercent: 0,
            options: [{ name: '3', price: 500 }],
            qty: 3
        },
        {
            key: 'HYBRID_TRANSPORT',
            name: 'TRANSPORT',
            category: 'Logistics',
            price: 1000,
            gstPercent: 0,
            options: [{ name: '3', price: 1000 }],
            qty: 3
        }
    ];
}

function getOffGridDefaultBom() {
    return [
        {
            key: 'OFF_GRID_MODULES',
            name: 'MODULES',
            category: 'OffGrid-Panel',
            price: 0,
            gstPercent: 5,
            options: [
                { name: 'JAKSON BIFACIAL (NDCR) 550W', price: 8415, ratePerWatt: 15.3 },
                { name: 'INA BIFACIAL (NDCR) 550W', price: 7150, ratePerWatt: 13 },
                { name: 'JAKSON TOPCON (NDCR) 585W', price: 9470, ratePerWatt: 16.2 },
                { name: 'UTL TOPCon Bi-Facial (NDCR) 550W', price: 8415, ratePerWatt: 15.3 },
                { name: 'UTL TOPCon Bi-Facial Dual Glass  (NDCR) 590W', price: 9198.1, ratePerWatt: 15.59 }
            ],
            qty: 6
        },
        {
            key: 'OFF_GRID_INVERTERS',
            name: 'INVERTERS',
            category: 'OffGrid-Inverter',
            price: 0,
            gstPercent: 5,
            options: [
                { name: 'Luminious 2Kva/24v Eco', price: 16159 },
                { name: 'Luminious 3Kva/36v Eco', price: 23778 },
                { name: 'Luminious 3.5Kva/48v', price: 30701 },
                { name: 'Luminious 5Kva/48v', price: 40666 },
                { name: 'Luminious 6Kva/96v', price: 47247 },
                { name: 'Luminious 7.5Kva/96v Eco', price: 64266 },
                { name: 'Luminious 10.1Kva/120v Eco', price: 82817 }
            ],
            qty: 1
        },
        {
            key: 'OFF_GRID_SOLAR_STRUCTURE_IN_KW',
            name: 'SOLAR STRUCTURE IN (KW)',
            category: 'OffGrid-Structure',
            price: 0,
            gstPercent: 18,
            options: [
                { name: '2', price: 8000 },
                { name: '3', price: 10000 },
                { name: '4', price: 15000 },
                { name: '5', price: 15000 },
                { name: '6', price: 20000 },
                { name: '7', price: 20000 },
                { name: '8', price: 20000 },
                { name: '9', price: 20000 },
                { name: '10', price: 20000 }
            ],
            qty: 5
        },
        {
            key: 'OFF_GRID_DC_CABLE',
            name: 'DC CABLE',
            category: 'OffGrid-BOS',
            price: 0,
            gstPercent: 18,
            options: [{ name: 'HAVELLS 4SQMM', price: 41 }],
            qty: 50
        },
        {
            key: 'OFF_GRID_EARTHING_CABLE',
            name: 'EARTHING CABLE',
            category: 'OffGrid-BOS',
            price: 0,
            gstPercent: 18,
            options: [{ name: 'PLAZA 16SQMM', price: 18.8 }],
            qty: 50
        },
        {
            key: 'OFF_GRID_DCDB_BOX',
            name: 'DCDB BOX',
            category: 'OffGrid-Protection',
            price: 0,
            gstPercent: 18,
            options: [
                { name: 'SINGLE PHASE', price: 1100 },
                { name: 'THREE PHASE', price: 2500 }
            ],
            qty: 1
        },
        {
            key: 'OFF_GRID_BATTERY',
            name: 'BATTERY',
            category: 'OffGrid-Battery',
            price: 0,
            gstPercent: 5,
            options: [
                { name: 'Luminious 150Ah/ 3Years', price: 11526 },
                { name: 'Luminious 150Ah/ 5Years', price: 12554 },
                { name: 'Luminious 200Ah/ 5Years', price: 16311 }
            ],
            qty: 4
        },
        {
            key: 'OFF_GRID_CONDUTE',
            name: 'CONDUTE',
            category: 'OffGrid-BOS',
            price: 0,
            gstPercent: 18,
            options: [{ name: '25MM 10FT', price: 152.5 }],
            qty: 20
        },
        {
            key: 'OFF_GRID_EARTHING_ROD_CHEMICAL',
            name: 'EARTHING ROD + CHEMICAL',
            category: 'OffGrid-BOS',
            price: 0,
            gstPercent: 18,
            options: [{ name: '2 MTR ROD + 25KG BAG', price: 525 }],
            qty: 2
        },
        {
            key: 'OFF_GRID_LA',
            name: 'LA',
            category: 'OffGrid-Protection',
            price: 0,
            gstPercent: 18,
            options: [{ name: '1 SET', price: 1100 }],
            qty: 1
        },
        {
            key: 'OFF_GRID_MISC',
            name: 'MISCELLINIOUS ITEMS (CABLE TIE,GLAND,CABLE,TAG,LUGS)',
            category: 'OffGrid-BOS',
            price: 0,
            gstPercent: 18,
            options: [{ name: '1 SET', price: 1000 }],
            qty: 1
        },
        {
            key: 'OFF_GRID_PIT_COVER',
            name: 'PIT COVER',
            category: 'OffGrid-Civil',
            price: 0,
            gstPercent: 18,
            options: [{ name: '1 SET', price: 115 }],
            qty: 2
        },
        {
            key: 'OFF_GRID_INC',
            name: 'INC',
            category: 'OffGrid-Documentation',
            price: 0,
            gstPercent: 18,
            options: [
                { name: '3', price: 2500 },
                { name: '4', price: 2500 },
                { name: '5', price: 2500 },
                { name: '6', price: 2500 },
                { name: '7', price: 2500 },
                { name: '8', price: 2500 },
                { name: '9', price: 2500 },
                { name: '10', price: 2500 }
            ],
            qty: 5
        },
        {
            key: 'OFF_GRID_CIVIL_MATERIAL',
            name: 'CIVIL MATERIAL',
            category: 'OffGrid-Civil',
            price: 0,
            gstPercent: 0,
            options: [
                { name: '3', price: 500 },
                { name: '4', price: 500 },
                { name: '5', price: 500 },
                { name: '6', price: 500 },
                { name: '7', price: 500 },
                { name: '8', price: 500 },
                { name: '9', price: 500 },
                { name: '10', price: 500 }
            ],
            qty: 5
        },
        {
            key: 'OFF_GRID_TRANSPORT',
            name: 'TRANSPORT',
            category: 'OffGrid-Logistics',
            price: 0,
            gstPercent: 0,
            options: [
                { name: '3', price: 1000 },
                { name: '4', price: 1000 },
                { name: '5', price: 1000 },
                { name: '6', price: 1000 },
                { name: '7', price: 1000 },
                { name: '8', price: 1000 },
                { name: '9', price: 1000 },
                { name: '10', price: 1000 }
            ],
            qty: 5
        }
    ];
}

export async function seedDefaultPlantTypesIfEmpty(db) {
    const [rows] = await db.execute('SELECT COUNT(*) AS cnt FROM plant_types');
    const cnt = Number(Array.isArray(rows) ? rows?.[0]?.cnt : 0);
    if (cnt > 0) return;

    const defaults = [
        { code: 'ON_GRID', name: 'On-Grid' },
        { code: 'OFF_GRID', name: 'Off-Grid' },
        { code: 'COMMERCIAL', name: 'Commercial' },
        { code: 'ATTA_CHAKKI', name: 'Aata Chakki' },
        { code: 'HYBRID', name: 'Hybrid' }
    ];

    for (const t of defaults) {
        const idRows = await db.query('SELECT UUID() as id');
        const id = idRows?.[0]?.[0]?.id;
        await db.execute(
            'INSERT INTO plant_types (id, code, name, is_active) VALUES (?, ?, ?, 1)',
            [id, t.code, t.name]
        );
    }
}

export async function seedDefaultMaterialsAndTemplatesIfEmpty() {
    try {
        const db = await getDb();
        await ensureMaterialsSchema(db);

        // Only seed materials since templates and plant types are not in the new schema
        console.log('Materials schema ensured');
        return { ok: true };
    } catch (e) {
        console.error('Error in seedDefaultMaterialsAndTemplatesIfEmpty:', e);
        throw e;
    }
}

export async function ensureOffGridDefaultsUpserted() {
    try {
        const db = await getDb();
        await ensureMaterialsSchema(db);
        
        // Since quotation templates are not in the new schema, just ensure materials
        console.log('Off-grid defaults: Materials schema ensured');
        return { ok: true };
    } catch (e) {
        console.error('Error in ensureOffGridDefaultsUpserted:', e);
        throw e;
    }
}

export async function ensureHybridDefaultsUpserted() {
    try {
        const db = await getDb();
        await ensureMaterialsSchema(db);
        
        // Since quotation templates are not in the new schema, just ensure materials
        console.log('Hybrid defaults: Materials schema ensured');
        return { ok: true };
    } catch (e) {
        console.error('Error in ensureHybridDefaultsUpserted:', e);
        throw e;
    }
}

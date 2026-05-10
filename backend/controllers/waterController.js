const { client } = require('../config/db');

// Parse the semicolon-delimited CSV and bulk-insert into Cassandra
const importDataset = async (req, res) => {
    try {
        const { csv } = req.body;
        if (!csv) {
            return res.status(400).json({ message: 'CSV data is required' });
        }

        const lines = csv.split('\n').filter((l) => l.trim());

        if (lines.length < 3) {
            return res.status(400).json({ message: 'CSV must have a header row and at least one data row' });
        }

        // Parse header to get years
        const headerCols = lines[1].split(';').map((c) => c.replace(/"/g, '').trim());
        const years = headerCols.slice(2).map(Number);

        let inserted = 0;
        const queries = [];

        for (let i = 2; i < lines.length; i++) {
            const cols = lines[i].split(';').map((c) => c.replace(/"/g, '').trim());
            const region = cols[1].replace(/^\.\./, '').trim(); 

            for (let j = 0; j < years.length; j++) {
                const val = cols[j + 2];
                if (!val || val === '..' || val === '...') continue;

                const efficiency = parseFloat(val);
                if (isNaN(efficiency)) continue;

                queries.push({
                    query: `INSERT INTO water_efficiency_by_region (region, year, efficiency) VALUES (?, ?, ?)`,
                    params: [region, years[j], efficiency],
                });
                inserted++;
            }
        }

        const BATCH_SIZE = 30;
        for (let i = 0; i < queries.length; i += BATCH_SIZE) {
            const batch = queries.slice(i, i + BATCH_SIZE);
            await client.batch(batch, { prepare: true });
        }

        res.json({ message: `Imported ${inserted} water efficiency data points` });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get all regions
const getRegions = async (req, res) => {
    try {
        const result = await client.execute('SELECT DISTINCT region FROM water_efficiency_by_region');
        const regions = result.rows.map((r) => r.region).sort();
        res.json(regions);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get all data points for a region
const getByRegion = async (req, res) => {
    try {
        const region = req.params.region.trim();
        const result = await client.execute(
            'SELECT * FROM water_efficiency_by_region WHERE region = ?',
            [region],
            { prepare: true }
        );
        const data = result.rows.map((r) => ({
            region: r.region,
            year: r.year,
            efficiency: r.efficiency,
        }));
        res.json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Create a new data point
const createOne = async (req, res) => {
    try {
        const { region, year, efficiency } = req.body;
        if (!region || year == null || efficiency == null) {
            return res.status(400).json({ message: 'Region, year, and efficiency are required' });
        }

        await client.execute(
            'INSERT INTO water_efficiency_by_region (region, year, efficiency) VALUES (?, ?, ?)',
            [region.trim(), parseInt(year), parseFloat(efficiency)],
            { prepare: true }
        );

        res.status(201).json({ region: region.trim(), year: parseInt(year), efficiency: parseFloat(efficiency) });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// Update an existing data point
const updateOne = async (req, res) => {
    try {
        const { region, year } = req.params;
        const { efficiency } = req.body;

        if (efficiency == null) {
            return res.status(400).json({ message: 'Efficiency value is required' });
        }

        await client.execute(
            'UPDATE water_efficiency_by_region SET efficiency = ? WHERE region = ? AND year = ?',
            [parseFloat(efficiency), region.trim(), parseInt(year)],
            { prepare: true }
        );

        res.json({ region: region.trim(), year: parseInt(year), efficiency: parseFloat(efficiency) });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// Delete a data point
const deleteOne = async (req, res) => {
    try {
        const { region, year } = req.params;
        await client.execute(
            'DELETE FROM water_efficiency_by_region WHERE region = ? AND year = ?',
            [region.trim(), parseInt(year)],
            { prepare: true }
        );
        res.json({ message: 'Deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { importDataset, getRegions, getByRegion, createOne, updateOne, deleteOne };
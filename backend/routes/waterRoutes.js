const express = require('express');
const router = express.Router();
const {
    importDataset,
    getRegions,
    getByRegion,
    createOne,
    updateOne,
    deleteOne,
} = require('../controllers/waterController'); // Pointing to the new controller

// POST /api/water/import — bulk import CSV
router.post('/import', importDataset);

// GET /api/water/regions — list all distinct regions
router.get('/regions', getRegions);

// POST /api/water — create a single data point
router.post('/', createOne);

// GET /api/water/:region — all years for a region
router.get('/:region', getByRegion);

// PUT /api/water/:region/:year — update value
router.put('/:region/:year', updateOne);

// DELETE /api/water/:region/:year — delete record
router.delete('/:region/:year', deleteOne);

module.exports = router;
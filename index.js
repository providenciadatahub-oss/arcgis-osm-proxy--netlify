const express = require('express');
const axios = require('axios');
const cors = require('cors');
const serverless = require('serverless-http'); // Adaptador para Netlify
const app = express();

app.use(cors());

// 1. Handshake para ArcGIS
app.get('/arcgis/rest/services/Nominatim/GeocodeServer', (req, res) => {
    res.json({
        currentVersion: 10.91,
        serviceDescription: "Proxy Nominatim Respaldo Netlify - Providencia",
        addressTypes: ["StreetAddress"],
        capabilities: "Geocode",
        spatialReference: { wkid: 4326, latestWkid: 4326 },
        locatorProperties: { MaxBatchSize: 100, MaxResultSize: 100 },
        locators: [],
        singleLineAddressField: { 
            name: "SingleLine", 
            type: "esriFieldTypeString", 
            alias: "Dirección", 
            length: 200 
        },
        candidateFields: [
            { name: "Shape", type: "esriFieldTypeGeometry", alias: "Shape" },
            { name: "Score", type: "esriFieldTypeDouble", alias: "Score" },
            { name: "Match_addr", type: "esriFieldTypeString", alias: "Match_addr" }
        ]
    });
});

// 2. Buscador con filtro Chile-Only
app.get('/arcgis/rest/services/Nominatim/GeocodeServer/findAddressCandidates', async (req, res) => {
    const query = req.query.SingleLine || req.query.address || "";
    if (!query) return res.json({ spatialReference: { wkid: 4326 }, candidates: [] });

    try {
        const response = await axios.get(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&countrycodes=cl`, {
            headers: { 'User-Agent': 'Providencia-Netlify-Proxy-Agent' }
        });
        
        const candidates = response.data.map(item => ({
            address: item.display_name,
            location: { x: parseFloat(item.lon), y: parseFloat(item.lat) },
            score: 100,
            attributes: { 
                Match_addr: item.display_name,
                Addr_type: "StreetAddress" 
            }
        }));
        
        res.json({ spatialReference: { wkid: 4326, latestWkid: 4326 }, candidates });
    } catch (error) {
        res.status(500).json({ error: "Error de conexión con Nominatim" });
    }
});

// Exportar para Netlify (no usamos app.listen aquí)
module.exports.handler = serverless(app);

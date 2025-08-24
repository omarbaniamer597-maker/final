// server.js
const express = require('express');
const fs = require('fs');
const app = express();

app.use(express.json());

app.post('/save-admins', (req, res) => {
    const adminsData = req.body;
    fs.writeFile('admins.json', JSON.stringify(adminsData, null, 2), (err) => {
        if (err) {
            res.status(500).send('Error saving data');
        } else {
            res.send('Data saved successfully');
        }
    });
});

app.listen(3000, () => {
    console.log('Server running on port 3000');
});
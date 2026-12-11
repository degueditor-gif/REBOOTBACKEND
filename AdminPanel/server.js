const express = require('express');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
const app = express();
const PORT = 3001;

app.use(express.json());
app.use(express.static(__dirname));

app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    next();
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/api/admin/motd', (req, res) => {
    try {
        const motdPath = path.join(__dirname, '../responses/motdTarget.json');
        const motdData = JSON.parse(fs.readFileSync(motdPath, 'utf8'));
        
        res.json({
            items: motdData.contentItems || []
        });
    } catch (err) {
        console.error(`Error reading MOTD: ${err.message}`);
        res.status(500).json({ error: 'Failed to read MOTD configuration' });
    }
});

app.put('/api/admin/motd', (req, res) => {
    try {
        const { items } = req.body;
        
        if (!Array.isArray(items)) {
            return res.status(400).json({ error: 'Items must be an array' });
        }
        
        const motdPath = path.join(__dirname, '../responses/motdTarget.json');
        const motdData = JSON.parse(fs.readFileSync(motdPath, 'utf8'));
        
        motdData.contentItems = items;
        
        fs.writeFileSync(motdPath, JSON.stringify(motdData, null, 4));
        
        console.log(`MOTD configuration updated: ${items.length} news page(s) saved`);
        
        res.json({ success: true, message: `MOTD configuration updated successfully with ${items.length} news page(s)` });
    } catch (err) {
        console.error(`Error updating MOTD: ${err.message}`);
        res.status(500).json({ error: 'Failed to update MOTD configuration' });
    }
});

app.get('/api/admin/contentpages', (req, res) => {
    try {
        const contentPagesPath = path.join(__dirname, '../responses/contentpages.json');
        const contentPagesData = JSON.parse(fs.readFileSync(contentPagesPath, 'utf8'));
        
        const title = contentPagesData.loginmessage?.loginmessage?.message?.title || '';
        const body = contentPagesData.loginmessage?.loginmessage?.message?.body || '';
        
        res.json({ title, body });
    } catch (err) {
        console.error(`Error reading content pages: ${err.message}`);
        res.status(500).json({ error: 'Failed to read content pages configuration' });
    }
});

app.put('/api/admin/contentpages', (req, res) => {
    try {
        const { title, body } = req.body;
        
        const contentPagesPath = path.join(__dirname, '../responses/contentpages.json');
        const contentPagesData = JSON.parse(fs.readFileSync(contentPagesPath, 'utf8'));
        
        let updatedCount = 0;
        
        if (contentPagesData.loginmessage?.loginmessage?.message) {
            if (title !== undefined) contentPagesData.loginmessage.loginmessage.message.title = title;
            if (body !== undefined) contentPagesData.loginmessage.loginmessage.message.body = body;
            updatedCount += 2;
        }
        
        if (contentPagesData.battleroyalenews?.messages) {
            contentPagesData.battleroyalenews.messages.forEach(msg => {
                if (msg.title === "Ascend" || msg.body === "Welcome To Ascend!") {
                    if (title !== undefined) msg.title = title;
                    if (body !== undefined) msg.body = body;
                    updatedCount += 2;
                }
            });
        }
        
        if (contentPagesData.survivalmessage?.overrideablemessage?.messages) {
            contentPagesData.survivalmessage.overrideablemessage.messages.forEach(msg => {
                if (msg.title === "Ascend" || msg.body === "Welcome To Ascend!") {
                    if (title !== undefined) msg.title = title;
                    if (body !== undefined) msg.body = body;
                    updatedCount += 2;
                }
            });
        }
        
        if (contentPagesData.emergencynotices?.emergencynotices) {
            contentPagesData.emergencynotices.emergencynotices.forEach(notice => {
                if (notice.title === "Ascend" || notice.body === "Welcome To Ascend!") {
                    if (title !== undefined) notice.title = title;
                    if (body !== undefined) notice.body = body;
                    updatedCount += 2;
                }
            });
        }
        
        if (contentPagesData.creativenews?.messages) {
            contentPagesData.creativenews.messages.forEach(msg => {
                if (msg.title === "Ascend" || msg.body === "Welcome To Ascend!") {
                    if (title !== undefined) msg.title = title;
                    if (body !== undefined) msg.body = body;
                    updatedCount += 2;
                }
            });
        }
        
        fs.writeFileSync(contentPagesPath, JSON.stringify(contentPagesData, null, 4));
        
        console.log(`Content pages configuration updated: ${updatedCount} fields changed`);
        
        res.json({ success: true, message: 'Content pages updated successfully', updatedCount });
    } catch (err) {
        console.error(`Error updating content pages: ${err.message}`);
        res.status(500).json({ error: 'Failed to update content pages configuration' });
    }
});

app.get('/api/admin/hotfixes', (req, res) => {
    try {
        const defaultGamePath = path.join(__dirname, '../CloudStorage/DefaultGame.ini');
        const defaultInputPath = path.join(__dirname, '../CloudStorage/DefaultInput.ini');
        const defaultRuntimeOptionsPath = path.join(__dirname, '../CloudStorage/DefaultRuntimeOptions.ini');
        const defaultEnginePath = path.join(__dirname, '../CloudStorage/DefaultEngine.ini');
        
        const defaultGameContent = fs.readFileSync(defaultGamePath, 'utf8').split('\n');
        const defaultGame = {
            line86: defaultGameContent[85] || '',
            line87: defaultGameContent[86] || '',
            line88: defaultGameContent[87] || ''
        };
        
        const defaultInputContent = fs.readFileSync(defaultInputPath, 'utf8').split('\n');
        const defaultInput = {
            line3: defaultInputContent[2] || ''
        };
        
        const defaultRuntimeOptions = fs.readFileSync(defaultRuntimeOptionsPath, 'utf8');
        const defaultEngine = fs.readFileSync(defaultEnginePath, 'utf8');
        
        res.json({
            defaultGame,
            defaultInput,
            defaultRuntimeOptions,
            defaultEngine
        });
    } catch (err) {
        console.error(`Error reading hotfixes: ${err.message}`);
        res.status(500).json({ error: 'Failed to read hotfixes configuration' });
    }
});

app.get('/api/admin/hotfixes/runtimeoptions', (req, res) => {
    try {
        const filePath = path.join(__dirname, '../CloudStorage/DefaultRuntimeOptions.ini');
        const content = fs.readFileSync(filePath, 'utf8');
        res.json({ content });
    } catch (err) {
        console.error(`Error reading DefaultRuntimeOptions.ini: ${err.message}`);
        res.status(500).json({ error: 'Failed to read file' });
    }
});

app.get('/api/admin/hotfixes/engine', (req, res) => {
    try {
        const filePath = path.join(__dirname, '../CloudStorage/DefaultEngine.ini');
        const content = fs.readFileSync(filePath, 'utf8');
        res.json({ content });
    } catch (err) {
        console.error(`Error reading DefaultEngine.ini: ${err.message}`);
        res.status(500).json({ error: 'Failed to read file' });
    }
});

app.put('/api/admin/hotfixes', (req, res) => {
    try {
        const { defaultGame, defaultInput, defaultRuntimeOptions, defaultEngine } = req.body;
        
        if (defaultGame) {
            const defaultGamePath = path.join(__dirname, '../CloudStorage/DefaultGame.ini');
            let content = fs.readFileSync(defaultGamePath, 'utf8').split('\n');
            
            while (content.length < 88) {
                content.push('');
            }
            
            if (defaultGame.line86 !== undefined) content[85] = defaultGame.line86;
            if (defaultGame.line87 !== undefined) content[86] = defaultGame.line87;
            if (defaultGame.line88 !== undefined) content[87] = defaultGame.line88;
            
            fs.writeFileSync(defaultGamePath, content.join('\n'));
        }
        
        if (defaultInput) {
            const defaultInputPath = path.join(__dirname, '../CloudStorage/DefaultInput.ini');
            let content = fs.readFileSync(defaultInputPath, 'utf8').split('\n');
            
            while (content.length < 3) {
                content.push('');
            }
            
            if (defaultInput.line3 !== undefined) content[2] = defaultInput.line3;
            
            fs.writeFileSync(defaultInputPath, content.join('\n'));
        }
        
        if (defaultRuntimeOptions !== undefined) {
            const defaultRuntimeOptionsPath = path.join(__dirname, '../CloudStorage/DefaultRuntimeOptions.ini');
            fs.writeFileSync(defaultRuntimeOptionsPath, defaultRuntimeOptions);
        }
        
        if (defaultEngine !== undefined) {
            const defaultEnginePath = path.join(__dirname, '../CloudStorage/DefaultEngine.ini');
            fs.writeFileSync(defaultEnginePath, defaultEngine);
        }
        
        console.log('Hotfixes configuration updated');
        res.json({ success: true, message: 'Hotfixes updated successfully' });
    } catch (err) {
        console.error(`Error updating hotfixes: ${err.message}`);
        res.status(500).json({ error: 'Failed to update hotfixes configuration' });
    }
});

app.get('/api/admin/online-players', async (req, res) => {
    try {
        const config = JSON.parse(fs.readFileSync(path.join(__dirname, '../Config/config.json'), 'utf8'));
        const backendPort = config.port || 3551;
        const backendUrl = `http://localhost:${backendPort}/clients`;
        
        const httpModule = require('http');
        
        httpModule.get(backendUrl, (response) => {
            let data = '';
            
            response.on('data', (chunk) => {
                data += chunk;
            });
            
            response.on('end', () => {
                try {
                    const clientsData = JSON.parse(data);
                    res.json({ 
                        onlinePlayers: clientsData.amount || 0,
                        success: true 
                    });
                } catch (err) {
                    console.error(`Error parsing clients data: ${err.message}`);
                    res.json({ 
                        onlinePlayers: 0,
                        success: false,
                        error: 'Failed to parse response' 
                    });
                }
            });
        }).on('error', (err) => {
            console.error(`Error fetching online players: ${err.message}`);
            res.json({ 
                onlinePlayers: 0,
                success: false,
                error: 'Failed to connect to backend' 
            });
        });
    } catch (err) {
        console.error(`Error in online players endpoint: ${err.message}`);
        res.json({ 
            onlinePlayers: 0,
            success: false,
            error: err.message 
        });
    }
});

app.listen(PORT, () => {
    console.log(`Admin Panel server running on http://localhost:${PORT}`);
    console.log(`Open http://localhost:${PORT} in your browser to access the admin panel`);
});

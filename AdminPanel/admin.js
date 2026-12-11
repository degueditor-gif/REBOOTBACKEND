let newsItems = [];
let currentEditingIndex = -1;


function generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}


function createDefaultNewsItem() {
    return {
        contentType: "content-item",
        contentId: generateId(),
        tcId: generateId(),
        contentFields: {
            body: {
                en: ""
            },
            entryType: "Website",
            image: [{
                width: 1920,
                height: 1080,
                url: ""
            }],
            tabTitleOverride: "",
            tileImage: [{
                width: 1024,
                height: 512,
                url: ""
            }],
            title: {
                en: ""
            },
            videoAutoplay: false,
            videoLoop: false,
            videoMute: false,
            videoStreamingEnabled: false,
            websiteButtonText: "",
            websiteURL: ""
        },
        contentHash: "OGFNHostingContentHash1337",
        contentSchemaName: "MotdWebsiteNewsWithVideo"
    };
}


function setupNavigation() {

    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const href = item.getAttribute('href');
            

            document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            

            if (href === '#news') {
                showSection('news-section');
            } else if (href === '#content') {
                showSection('content-section');
            } else if (href === '#hotfixes') {
                showSection('hotfixes-section');
                loadHotfixes();
            }
        });
    });


    const frontendHeader = document.querySelector('.nav-section-header');
    if (frontendHeader) {
        frontendHeader.addEventListener('click', () => {
            const content = document.querySelector('.nav-section-content');
            content.classList.toggle('active');
        });
    }
}

function showSection(sectionId) {
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');
}


function updatePreview() {
    const title = document.getElementById('editorTitle').value || 'News Title';
    const body = document.getElementById('editorBody').value || 'News description will appear here...';
    const imageUrl = document.getElementById('editorLobbyImage').value;

    document.getElementById('previewTitle').textContent = title;
    document.getElementById('previewBody').textContent = body;

    const previewImage = document.getElementById('previewMainImage');
    if (imageUrl) {
        previewImage.innerHTML = `<img src="${imageUrl}" alt="Preview" onerror="this.style.display='none'; this.parentElement.innerHTML='<p class=\\'no-preview\\'>Invalid image URL</p>'">`;
    } else {
        previewImage.innerHTML = '<p class="no-preview">No image preview</p>';
    }
}

function setupEditorListeners() {
    ['editorTitle', 'editorBody', 'editorLobbyImage', 'editorClickImage', 'editorTabTitle', 'editorButtonText', 'editorWebsiteUrl'].forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('input', () => {
                updatePreview();
                if (currentEditingIndex >= 0) {
                    saveCurrentItemToArray();
                }
                

                if (id === 'editorLobbyImage') {
                    updateImagePreview('previewLobbySmall', element.value);
                } else if (id === 'editorClickImage') {
                    updateImagePreview('previewClickSmall', element.value);
                }
            });
        }
    });
}

function updateImagePreview(previewId, url) {
    const preview = document.getElementById(previewId);
    if (url) {
        preview.innerHTML = `<img src="${url}" alt="Preview" onerror="this.style.display='none'; this.parentElement.innerHTML='<p class=\\'no-preview\\'>Invalid URL</p>'">`;
    } else {
        preview.innerHTML = '<p class="no-preview">No preview</p>';
    }
}


function saveCurrentItemToArray() {
    if (currentEditingIndex < 0 || !newsItems[currentEditingIndex]) return;

    const item = newsItems[currentEditingIndex];
    item.contentFields.title.en = document.getElementById('editorTitle').value || '';
    item.contentFields.body.en = document.getElementById('editorBody').value || '';
    item.contentFields.tabTitleOverride = document.getElementById('editorTabTitle').value || '';
    item.contentFields.websiteButtonText = document.getElementById('editorButtonText').value || '';
    item.contentFields.websiteURL = document.getElementById('editorWebsiteUrl').value || '';
    
    if (!item.contentFields.image[0]) item.contentFields.image[0] = { width: 1920, height: 1080 };
    item.contentFields.image[0].url = document.getElementById('editorLobbyImage').value || '';
    
    if (!item.contentFields.tileImage[0]) item.contentFields.tileImage[0] = { width: 1024, height: 512 };
    item.contentFields.tileImage[0].url = document.getElementById('editorClickImage').value || '';
}


function loadItemIntoEditor(index) {
    if (index < 0 || index >= newsItems.length) {
        // Clearingg
        document.getElementById('editorTitle').value = '';
        document.getElementById('editorBody').value = '';
        document.getElementById('editorLobbyImage').value = '';
        document.getElementById('editorClickImage').value = '';
        document.getElementById('editorTabTitle').value = '';
        document.getElementById('editorButtonText').value = '';
        document.getElementById('editorWebsiteUrl').value = '';
        updatePreview();
        return;
    }

    saveCurrentItemToArray(); 
    
    currentEditingIndex = index;
    const item = newsItems[index];
    
    document.getElementById('editorTitle').value = item.contentFields.title?.en || '';
    document.getElementById('editorBody').value = item.contentFields.body?.en || '';
    document.getElementById('editorLobbyImage').value = item.contentFields.image?.[0]?.url || '';
    document.getElementById('editorClickImage').value = item.contentFields.tileImage?.[0]?.url || '';
    document.getElementById('editorTabTitle').value = item.contentFields.tabTitleOverride || '';
    document.getElementById('editorButtonText').value = item.contentFields.websiteButtonText || '';
    document.getElementById('editorWebsiteUrl').value = item.contentFields.websiteURL || '';
    
    updatePreview();
    updateImagePreview('previewLobbySmall', item.contentFields.image?.[0]?.url || '');
    updateImagePreview('previewClickSmall', item.contentFields.tileImage?.[0]?.url || '');
    
    
    document.querySelectorAll('.news-item-card').forEach(card => {
        card.classList.remove('active');
    });
    const card = document.querySelector(`.news-item-card[data-index="${index}"]`);
    if (card) card.classList.add('active');
}


function renderNewsItems() {
    const newsListEl = document.getElementById('newsList');
    
    if (newsItems.length === 0) {
        newsListEl.innerHTML = `
            <div class="empty-state">
                <h3>No news pages yet</h3>
                <p>Click "Add New" to create your first news page</p>
            </div>
        `;
        return;
    }
    
    newsListEl.innerHTML = newsItems.map((item, index) => {
        const imageUrl = item.contentFields.tileImage?.[0]?.url || item.contentFields.image?.[0]?.url || '';
        const title = item.contentFields.title?.en || 'Untitled';
        const body = item.contentFields.body?.en || 'No description';
        const previewBody = body.length > 100 ? body.substring(0, 100) + '...' : body;
        
        return `
            <div class="news-item-card" data-index="${index}" onclick="loadItemIntoEditor(${index})">
                <div class="news-item-image">
                    ${imageUrl ? `<img src="${imageUrl}" alt="${title}" onerror="this.style.display='none'">` : '<p class="no-preview">No image</p>'}
                </div>
                <div class="news-item-content">
                    <h4 class="news-item-title">${title}</h4>
                    <p class="news-item-body">${previewBody}</p>
                    <div class="news-item-actions">
                        <button class="btn btn-secondary" onclick="event.stopPropagation(); loadItemIntoEditor(${index})">View</button>
                        <button class="btn btn-delete" onclick="event.stopPropagation(); deleteNewsItem(${index})">🗑️</button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}


function addNewsItem() {
    saveCurrentItemToArray(); 
    newsItems.push(createDefaultNewsItem());
    renderNewsItems();
    loadItemIntoEditor(newsItems.length - 1);
    showMessage('New news page added!', 'success');
}


function deleteNewsItem(index) {
    if (confirm(`Are you sure you want to delete this news page?`)) {
        newsItems.splice(index, 1);
        renderNewsItems();
        if (currentEditingIndex === index) {
            currentEditingIndex = -1;
            loadItemIntoEditor(-1);
        } else if (currentEditingIndex > index) {
            currentEditingIndex--;
        }
        showMessage('News page deleted!', 'success');
    }
}


window.deleteNewsItem = deleteNewsItem;
window.loadItemIntoEditor = loadItemIntoEditor;


async function loadCurrentValues() {
    try {
        const response = await fetch('/api/admin/motd');
        if (!response.ok) {
            throw new Error('Failed to load current values');
        }
        
        const data = await response.json();
        newsItems = data.items || [];
        renderNewsItems();
        if (newsItems.length > 0) {
            loadItemIntoEditor(0);
        }
        showMessage('Values loaded successfully!', 'success');
    } catch (error) {
        showMessage('Error loading values: ' + error.message, 'error');
    }
}


async function saveChanges() {
    try {
        saveCurrentItemToArray(); 
        
        const response = await fetch('/api/admin/motd', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ items: newsItems })
        });
        
        if (!response.ok) {
            throw new Error('Failed to save changes');
        }
        
        const result = await response.json();
        renderNewsItems();
        showMessage('All changes saved successfully!', 'success');
    } catch (error) {
        showMessage('Error saving changes: ' + error.message, 'error');
    }
}


function showMessage(text, type) {
    const messageEl = document.getElementById('message');
    messageEl.textContent = text;
    messageEl.className = `message ${type}`;
    messageEl.style.display = 'block';
    

    setTimeout(() => {
        messageEl.style.display = 'none';
    }, 5000);
}


async function loadContentPages() {
    try {
        const response = await fetch('/api/admin/contentpages');
        if (!response.ok) {
            throw new Error('Failed to load content pages values');
        }
        
        const data = await response.json();
        document.getElementById('contentTitle').value = data.title || '';
        document.getElementById('contentBody').value = data.body || '';
    } catch (error) {
        console.error('Error loading content pages:', error);
    }
}


async function saveContentPages() {
    try {
        const title = document.getElementById('contentTitle').value;
        const body = document.getElementById('contentBody').value;
        
        const response = await fetch('/api/admin/contentpages', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ title, body })
        });
        
        if (!response.ok) {
            throw new Error('Failed to save content pages changes');
        }
        
        const result = await response.json();
        showMessage(`Successfully updated ${result.updatedCount} instances!`, 'success');
    } catch (error) {
        showMessage('Error saving content pages: ' + error.message, 'error');
    }
}


async function loadHotfixes() {
    try {
        const response = await fetch('/api/admin/hotfixes');
        if (!response.ok) {
            throw new Error('Failed to load hotfixes');
        }
        
        const data = await response.json();
        document.getElementById('defaultGameLine86').value = data.defaultGame?.line86 || '';
        document.getElementById('defaultGameLine87').value = data.defaultGame?.line87 || '';
        document.getElementById('defaultGameLine88').value = data.defaultGame?.line88 || '';
        document.getElementById('defaultInputLine3').value = data.defaultInput?.line3 || '';
        

        if (data.defaultRuntimeOptions) {
            document.getElementById('defaultRuntimeOptions').value = data.defaultRuntimeOptions;
        }
        if (data.defaultEngine) {
            document.getElementById('defaultEngine').value = data.defaultEngine;
        }
    } catch (error) {
        showMessage('Error loading hotfixes: ' + error.message, 'error');
    }
}


async function saveHotfixes() {
    try {
        const data = {
            defaultGame: {
                line86: document.getElementById('defaultGameLine86').value,
                line87: document.getElementById('defaultGameLine87').value,
                line88: document.getElementById('defaultGameLine88').value
            },
            defaultInput: {
                line3: document.getElementById('defaultInputLine3').value
            },
            defaultRuntimeOptions: document.getElementById('defaultRuntimeOptions').value,
            defaultEngine: document.getElementById('defaultEngine').value
        };
        
        const response = await fetch('/api/admin/hotfixes', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        if (!response.ok) {
            throw new Error('Failed to save hotfixes');
        }
        
        showMessage('Hotfixes saved successfully!', 'success');
    } catch (error) {
        showMessage('Error saving hotfixes: ' + error.message, 'error');
    }
}


async function loadRuntimeOptions() {
    try {
        const response = await fetch('/api/admin/hotfixes/runtimeoptions');
        if (!response.ok) throw new Error('Failed to load file');
        const data = await response.json();
        document.getElementById('defaultRuntimeOptions').value = data.content || '';
        showMessage('DefaultRuntimeOptions.ini reloaded!', 'success');
    } catch (error) {
        showMessage('Error loading file: ' + error.message, 'error');
    }
}

async function loadEngine() {
    try {
        const response = await fetch('/api/admin/hotfixes/engine');
        if (!response.ok) throw new Error('Failed to load file');
        const data = await response.json();
        document.getElementById('defaultEngine').value = data.content || '';
        showMessage('DefaultEngine.ini reloaded!', 'success');
    } catch (error) {
        showMessage('Error loading file: ' + error.message, 'error');
    }
}


document.addEventListener('DOMContentLoaded', () => {
    setupNavigation();
    setupEditorListeners();
    
    document.getElementById('addNewsBtn').addEventListener('click', addNewsItem);
    document.getElementById('saveBtn').addEventListener('click', saveChanges);
    
    document.getElementById('loadContentPagesBtn').addEventListener('click', loadContentPages);
    document.getElementById('saveContentPagesBtn').addEventListener('click', saveContentPages);
    
    document.getElementById('saveHotfixesBtn').addEventListener('click', saveHotfixes);
    document.getElementById('loadRuntimeOptionsBtn').addEventListener('click', loadRuntimeOptions);
    document.getElementById('loadEngineBtn').addEventListener('click', loadEngine);
    
  
    loadCurrentValues();
    loadContentPages();
});

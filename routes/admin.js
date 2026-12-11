const express = require("express");
const app = express.Router();
const fs = require("fs");
const path = require("path");
const functions = require("../structs/functions.js");
const log = require("../structs/log.js");
const error = require("../structs/error.js");
const { verifyToken } = require("../tokenManager/tokenVerify.js");
const User = require("../model/user.js");
const Profiles = require("../model/profiles.js");
const UserStats = require("../model/userstats.js");
const config = JSON.parse(require("fs").readFileSync("./Config/config.json").toString());

// Verify admin privileges
function verifyAdmin(req, res, next) {
    // Check if user is in moderators list
    const isModerator = config.moderators.includes(req.user.accountId);
    
    if (!isModerator) {
        return error.createError(
            "errors.com.epicgames.common.missing_permission",
            "You do not have permission to access this resource",
            undefined, 403, undefined, 403, res
        );
    }
    
    next();
}

// Get server statistics
app.get("/fortnite/api/admin/stats", verifyToken, verifyAdmin, async (req, res) => {
    log.debug("GET /fortnite/api/admin/stats");
    
    try {
        const totalUsers = await User.countDocuments();
        const activeUsers = await User.countDocuments({ banned: false });
        const bannedUsers = await User.countDocuments({ banned: true });
        
        const totalProfiles = await Profiles.countDocuments();
        
        const onlineUsers = global.Clients ? global.Clients.length : 0;
        
        // Get top players by stats
        const topPlayers = await UserStats.find({})
            .sort({ "stats.eliminations": -1 })
            .limit(10)
            .lean();
        
        res.json({
            totalUsers,
            activeUsers,
            bannedUsers,
            totalProfiles,
            onlineUsers,
            topPlayers: topPlayers.map(p => ({
                accountId: p.accountId,
                eliminations: p.stats?.eliminations || 0
            }))
        });
    } catch (err) {
        log.error(`Error fetching admin stats: ${err.message}`);
        res.json({
            totalUsers: 0,
            activeUsers: 0,
            bannedUsers: 0,
            totalProfiles: 0,
            onlineUsers: 0,
            topPlayers: []
        });
    }
});

// Get user list with pagination
app.get("/fortnite/api/admin/users", verifyToken, verifyAdmin, async (req, res) => {
    log.debug("GET /fortnite/api/admin/users");
    
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const skip = (page - 1) * limit;
        
        const searchQuery = req.query.search || "";
        const query = searchQuery ? { 
            $or: [
                { username: { $regex: searchQuery, $options: "i" } },
                { accountId: { $regex: searchQuery, $options: "i" } },
                { email: { $regex: searchQuery, $options: "i" } }
            ]
        } : {};
        
        const users = await User.find(query)
            .skip(skip)
            .limit(limit)
            .sort({ created: -1 })
            .lean();
        
        const total = await User.countDocuments(query);
        
        res.json({
            users,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        log.error(`Error fetching users: ${err.message}`);
        res.json({ users: [], pagination: { page: 1, limit: 50, total: 0, pages: 1 } });
    }
});

// Ban/unban user
app.post("/fortnite/api/admin/users/:accountId/ban", verifyToken, verifyAdmin, async (req, res) => {
    log.debug(`POST /fortnite/api/admin/users/${req.params.accountId}/ban`);
    
    try {
        const { reason } = req.body;
        
        const user = await User.findOne({ accountId: req.params.accountId });
        
        if (!user) {
            return error.createError(
                "errors.com.epicgames.account.account_not_found",
                "User not found",
                [req.params.accountId], 18007, undefined, 404, res
            );
        }
        
        user.banned = true;
        await user.save();
        
        log.admin(`User ${req.params.accountId} banned by ${req.user.accountId}. Reason: ${reason || "No reason provided"}`);
        
        res.json({ success: true, message: "User banned successfully" });
    } catch (err) {
        log.error(`Error banning user: ${err.message}`);
        error.createError(
            "errors.com.epicgames.admin.ban_failed",
            "Failed to ban user",
            undefined, 12816, undefined, 500, res
        );
    }
});

app.post("/fortnite/api/admin/users/:accountId/unban", verifyToken, verifyAdmin, async (req, res) => {
    log.debug(`POST /fortnite/api/admin/users/${req.params.accountId}/unban`);
    
    try {
        const user = await User.findOne({ accountId: req.params.accountId });
        
        if (!user) {
            return error.createError(
                "errors.com.epicgames.account.account_not_found",
                "User not found",
                [req.params.accountId], 18007, undefined, 404, res
            );
        }
        
        user.banned = false;
        await user.save();
        
        log.admin(`User ${req.params.accountId} unbanned by ${req.user.accountId}`);
        
        res.json({ success: true, message: "User unbanned successfully" });
    } catch (err) {
        log.error(`Error unbanning user: ${err.message}`);
        error.createError(
            "errors.com.epicgames.admin.unban_failed",
            "Failed to unban user",
            undefined, 12817, undefined, 500, res
        );
    }
});

// Grant/remove items
app.post("/fortnite/api/admin/users/:accountId/items/grant", verifyToken, verifyAdmin, async (req, res) => {
    log.debug(`POST /fortnite/api/admin/users/${req.params.accountId}/items/grant`);
    
    try {
        const { items } = req.body;
        
        if (!items || !Array.isArray(items)) {
            return error.createError(
                "errors.com.epicgames.validation.validation_failed",
                "Items array required",
                ["items"], 1040, undefined, 400, res
            );
        }
        
        const profiles = await Profiles.findOne({ accountId: req.params.accountId });
        
        if (!profiles) {
            return error.createError(
                "errors.com.epicgames.modules.profile.profile_not_found",
                "Profile not found",
                [req.params.accountId], 12806, undefined, 404, res
            );
        }
        
        // Grant items
        for (const item of items) {
            if (item.templateId) {
                profiles.profiles.athena.items[item.templateId] = {
                    templateId: item.templateId,
                    attributes: {
                        item_seen: false
                    }
                };
            }
        }
        
        await profiles.save();
        
        log.admin(`Items granted to ${req.params.accountId} by ${req.user.accountId}`);
        
        res.json({ success: true, message: "Items granted successfully" });
    } catch (err) {
        log.error(`Error granting items: ${err.message}`);
        error.createError(
            "errors.com.epicgames.admin.items_grant_failed",
            "Failed to grant items",
            undefined, 12818, undefined, 500, res
        );
    }
});

// Broadcast message to all players
app.post("/fortnite/api/admin/broadcast", verifyToken, verifyAdmin, async (req, res) => {
    log.debug("POST /fortnite/api/admin/broadcast");
    
    try {
        const { message, title, type } = req.body;
        
        if (!message) {
            return error.createError(
                "errors.com.epicgames.validation.validation_failed",
                "Message is required",
                ["message"], 1040, undefined, 400, res
            );
        }
        
        // Send broadcast to all connected clients
        if (global.Clients && global.Clients.length > 0) {
            global.Clients.forEach(client => {
                functions.sendXmppMessageToId(client.accountId, {
                    type: "broadcast",
                    title: title || "Admin Broadcast",
                    message: message,
                    broadcastType: type || "info"
                });
            });
        }
        
        log.admin(`Broadcast sent by ${req.user.accountId}: ${message}`);
        
        res.json({ success: true, message: "Broadcast sent successfully" });
    } catch (err) {
        log.error(`Error sending broadcast: ${err.message}`);
        error.createError(
            "errors.com.epicgames.admin.broadcast_failed",
            "Failed to send broadcast",
            undefined, 12819, undefined, 500, res
        );
    }
});

// Serve admin panel HTML
app.get("/admin", (req, res) => {
    const adminPanelPath = path.join(__dirname, "../AdminPanel/index.html");
    res.sendFile(adminPanelPath);
});

// Serve admin panel static files (CSS, JS)
app.get("/admin/:file", (req, res) => {
    const file = req.params.file;
    const allowedFiles = ["styles.css", "admin.js"];
    
    if (!allowedFiles.includes(file)) {
        return error.createError(
            "errors.com.epicgames.common.not_found",
            "File not found",
            undefined, 1004, undefined, 404, res
        );
    }
    
    const filePath = path.join(__dirname, "../AdminPanel", file);
    res.sendFile(filePath);
});

// Get MOTD configuration - reads directly from responses/motdTarget.json
app.get("/api/admin/motd", (req, res) => {
    try {
        // Reads directly from the file in the responses folder
        const motdPath = path.join(__dirname, "../responses/motdTarget.json");
        const motdData = JSON.parse(fs.readFileSync(motdPath, "utf8"));
        
        // Return all content items
        res.json({
            items: motdData.contentItems || []
        });
    } catch (err) {
        log.error(`Error reading MOTD: ${err.message}`);
        error.createError(
            "errors.com.epicgames.admin.motd_read_failed",
            "Failed to read MOTD configuration",
            undefined, 12820, undefined, 500, res
        );
    }
});

// Update MOTD configuration - writes directly to responses/motdTarget.json
app.put("/api/admin/motd", (req, res) => {
    try {
        const { items } = req.body;
        
        if (!Array.isArray(items)) {
            return error.createError(
                "errors.com.epicgames.validation.validation_failed",
                "Items must be an array",
                ["items"], 1040, undefined, 400, res
            );
        }
        
        // Reads directly from the file in the responses folder
        const motdPath = path.join(__dirname, "../responses/motdTarget.json");
        const motdData = JSON.parse(fs.readFileSync(motdPath, "utf8"));
        
        // Replace all content items with the new ones
        motdData.contentItems = items;
        
        // Writes directly to the file in the responses folder
        fs.writeFileSync(motdPath, JSON.stringify(motdData, null, 4));
        
        log.admin(`MOTD configuration updated: ${items.length} news page(s) saved`);
        
        res.json({ success: true, message: `MOTD configuration updated successfully with ${items.length} news page(s)` });
    } catch (err) {
        log.error(`Error updating MOTD: ${err.message}`);
        error.createError(
            "errors.com.epicgames.admin.motd_update_failed",
            "Failed to update MOTD configuration",
            undefined, 12821, undefined, 500, res
        );
    }
});

module.exports = app;


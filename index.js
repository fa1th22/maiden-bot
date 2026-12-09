    


// ==========================================================
// 1. IMPORTS & WEB SERVER 
// ==========================================================
const { Client, GatewayIntentBits, Partials, EmbedBuilder, AttachmentBuilder } = require('discord.js');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('Bot is active and running!');
});

app.listen(PORT, () => {
    console.log(`Web server listening on port ${PORT}`);
});

// ==========================================================
// 2. CONFIGURATION & IDs
// ==========================================================
const CONFIG = {
    TOKEN: process.env.TOKEN,
    TITLES_CHANNEL_ID: '1527697750701903902',
    WELCOME_CHANNEL_ID: '1527764233872478259',
    RULES_CHANNEL_ID: '1528947871469277337',

    GENDER_MESSAGE_ID: '1529309150549381150',
    AGE_MESSAGE_ID: '1529311002259226705',
    BUILD_MESSAGE_ID: '1529313035850616962',
    NOTIF_MESSAGE_ID: '1529315478978433096',
    RULES_MESSAGE_ID: '1529316728352542791',

    RULES_ROLES: {
        '1527793574614405282': '1527396616871481446' 
    },
    
    GENDER_ROLES: {
        '1527740678904217753': '1527767895935815750',
        '1527741710140964975': '1527768038395346995',
        '1527810586476286202': '1527768077297520730'
    },
    AGE_ROLES: {
        '1527810013693874298': '1527813175418818710',
        '1527812664103927818': '1527813308206416024',
        '1527810465642840204': '1527813347699986552'
    },
    BUILD_ROLES: {
        '1529312231219531928': '1527736673973305344',
        '1527732953453695086': '1527736733641216151',
        '1527737783765172264': '1527736772346253322',
        '1527732978376114319': '1527736817837801522',
        '1527733511165968435': '1527737017285218385',
        '1527737759337283835': '1527736869507305652',
        '1527733043689816395': '1527737060922884146',
        '1527733016829624441': '1527737095395737660',
        '1527737711576748263': '1527737135774437498'
    },
    NOTIF_ROLES: {
        '1527793713009524916': '1527796519799881728',
        '1527793077652295680': '1527796742555435161',
        '1527795758856667207': '1527796861082275840'
    }
};

if (!CONFIG.TOKEN) {
    console.error("Missing TOKEN environment variable.");
    process.exit(1);
}

// ==========================================================
// 3. DISCORD CLIENT SETUP (INTENTS & PARTIALS)
// ==========================================================
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.MessageContent
    ],
    partials: [
        Partials.Message,
        Partials.Channel,
        Partials.Reaction,
        Partials.GuildMember
    ]
});

// ==========================================================
// 4. BOT STARTUP: INITIALIZE REACTION MENUS
// ==========================================================
client.once('ready', async () => {
    console.log(`${client.user.tag} is online.`);

    try {
        const channel = await client.channels.fetch(CONFIG.TITLES_CHANNEL_ID);

       const menus = [
    { channelId: CONFIG.TITLES_CHANNEL_ID, msgId: CONFIG.GENDER_MESSAGE_ID, roles: CONFIG.GENDER_ROLES },
    { channelId: CONFIG.TITLES_CHANNEL_ID, msgId: CONFIG.AGE_MESSAGE_ID, roles: CONFIG.AGE_ROLES },
    { channelId: CONFIG.TITLES_CHANNEL_ID, msgId: CONFIG.BUILD_MESSAGE_ID, roles: CONFIG.BUILD_ROLES },
    { channelId: CONFIG.TITLES_CHANNEL_ID, msgId: CONFIG.NOTIF_MESSAGE_ID, roles: CONFIG.NOTIF_ROLES },
    { channelId: CONFIG.RULES_CHANNEL_ID, msgId: CONFIG.RULES_MESSAGE_ID, roles: CONFIG.RULES_ROLES }
];

        for (const menu of menus) {
    const channel = await client.channels.fetch(menu.channelId).catch(console.error);
    if (!channel) continue;

    const msg = await channel.messages.fetch(menu.msgId).catch(err => {
        console.error(`Couldn't fetch message ${menu.msgId}:`, err);
        return null;
    });

    if (!msg) continue;

    for (const emojiId of Object.keys(menu.roles)) {
        if (!msg.reactions.cache.has(emojiId) && !msg.reactions.cache.find(r => r.emoji.name === emojiId)) {
            await msg.react(emojiId).catch(console.error);
        }
    }
}
        console.log("Reaction menus initialized.");
    } catch (err) {
        console.error("Error initializing reactions:", err);
    }
});

// ==========================================================
// 5. REACTION ROLES: ADD ROLE WHEN REACTED
// ==========================================================
client.on('messageReactionAdd', async (reaction, user) => {
    if (user.bot) return;

    try {
        if (reaction.partial) await reaction.fetch();

        const isGender = reaction.message.id === CONFIG.GENDER_MESSAGE_ID;
        const isAge = reaction.message.id === CONFIG.AGE_MESSAGE_ID;
        const isBuild = reaction.message.id === CONFIG.BUILD_MESSAGE_ID;
        const isNotif = reaction.message.id === CONFIG.NOTIF_MESSAGE_ID;
        const isRules = reaction.message.id === CONFIG.RULES_MESSAGE_ID;

        if (!isGender && !isAge && !isBuild && !isNotif && !isRules) return;

        let roleMap;
        if (isGender) roleMap = CONFIG.GENDER_ROLES;
        else if (isAge) roleMap = CONFIG.AGE_ROLES;
        else if (isBuild) roleMap = CONFIG.BUILD_ROLES;
        else if (isRules) roleMap = CONFIG.RULES_ROLES;
        else roleMap = CONFIG.NOTIF_ROLES;

        const emojiKey = reaction.emoji.id || reaction.emoji.name;
        const roleId = roleMap[emojiKey];
        
        if (!roleId) return;

        const member = await reaction.message.guild.members.fetch(user.id);

        if (isGender || isAge) {
            for (const id of Object.values(roleMap)) {
                if (member.roles.cache.has(id)) {
                    await member.roles.remove(id).catch(() => {});
                }
            }

            for (const react of reaction.message.reactions.cache.values()) {
                if (react.emoji.id !== reaction.emoji.id && roleMap[react.emoji.id]) {
                    await react.users.remove(user.id).catch(() => {});
                }
            }
        }

        await member.roles.add(roleId).catch(console.error);
    } catch (err) {
        console.error("Reaction Add Error:", err);
    }
});

// ==========================================================
// 6. REACTION ROLES: REMOVE ROLE WHEN UN-REACTED
// ==========================================================
client.on('messageReactionRemove', async (reaction, user) => {
    if (user.bot) return;

    try {
        if (reaction.partial) await reaction.fetch();

       let roleMap;
        if (reaction.message.id === CONFIG.GENDER_MESSAGE_ID) roleMap = CONFIG.GENDER_ROLES;
        else if (reaction.message.id === CONFIG.AGE_MESSAGE_ID) roleMap = CONFIG.AGE_ROLES;
        else if (reaction.message.id === CONFIG.BUILD_MESSAGE_ID) roleMap = CONFIG.BUILD_ROLES;
        else if (reaction.message.id === CONFIG.NOTIF_MESSAGE_ID) roleMap = CONFIG.NOTIF_ROLES;
        else if (reaction.message.id === CONFIG.RULES_MESSAGE_ID) roleMap = CONFIG.RULES_ROLES;

        if (!roleMap) return;

        const roleId = roleMap[reaction.emoji.id];
        if (!roleId) return;

        const member = await reaction.message.guild.members.fetch(user.id);
        await member.roles.remove(roleId).catch(console.error);
    } catch (err) {
        console.error("Reaction Remove Error:", err);
    }
});

// ==========================================================
// 7. HELPER FUNCTION: NUMBER SUFFIXES (1st, 2nd, 3rd)
// ==========================================================
function ordinal(number) {
    if (number % 100 >= 11 && number % 100 <= 13) return `${number}th`;
    switch (number % 10) {
        case 1: return `${number}st`;
        case 2: return `${number}nd`;
        case 3: return `${number}rd`;
        default: return `${number}th`;
    }
}

// ==========================================================
// 8. WELCOME MESSAGE: NEW MEMBER JOINS
// ==========================================================
client.on('guildMemberAdd', async (member) => {
    const channel = member.guild.channels.cache.get(CONFIG.WELCOME_CHANNEL_ID);
    if (!channel) {
        console.log("Welcome channel not found.");
        return;
    }

    const memberNumber = ordinal(member.guild.memberCount);
    
    // 1. Build the attachment from your newly uploaded local file
    const welcomeImage = new AttachmentBuilder('./bonfire.jpeg');

    const embed = new EmbedBuilder()
        .setColor('#000000')
        .setTitle('welcome!')
        .setDescription(`welcome to the fold, ${member}!`)
        // 2. Tell the embed to use the attached file (the name must match exactly)
        .setImage('attachment://bonfire.jpeg')
        .setFooter({ text: `${memberNumber} to enter the hold` });

    // 3. Send both the embed AND the file in the payload
    await channel.send({ content: ``, embeds: [embed], files: [welcomeImage] });
});
// ==========================================================
// 9. SERVER BOOST MESSAGE
// ==========================================================

client.on('guildMemberUpdate', async (oldMember, newMember) => {
    // User JUST STARTED boosting
    if (!oldMember.premiumSince && newMember.premiumSince) {
        const announcementChannelId = '1527904649217314967';
        
        // Use the relative path to where the image is saved in your project folder
        const imagePath = './roundtable hold.png'; 

        try {
            // Build the image attachment using the local file
            const boostImage = new AttachmentBuilder(imagePath);

            const channel = newMember.guild.channels.cache.get(announcementChannelId);
            if (channel) {
                await channel.send({
                    content: `♱ thank you so much for boosting the server, <@${newMember.id}>!`,
                    files: [boostImage] 
                });
            }
        } catch (error) {
            console.error('Failed to send server boost message:', error);
        }
    } 
});
// ==========================================================
// 10. TWITCH LIVE STREAM NOTIFS
// ==========================================================
const TWITCH_CONFIG = {
    USERNAME: 'faithreplicant',
    CLIENT_ID: process.env.TWITCH_CLIENT_ID,
    CLIENT_SECRET: process.env.TWITCH_CLIENT_SECRET,
    CHANNEL_ID: '1527904649217314967',
    ROLE_ID: '1527796742555435161',
    CHECK_INTERVAL: 60000
};

let twitchAccessToken = null;
let twitchTokenExpires = 0;
let lastStreamId = null;
let twitchCheckRunning = false;

// Get Twitch access token
async function getTwitchToken() {
    const response = await fetch(
        'https://id.twitch.tv/oauth2/token',
        {
            method: 'POST',
            body: new URLSearchParams({
                client_id: TWITCH_CONFIG.CLIENT_ID,
                client_secret: TWITCH_CONFIG.CLIENT_SECRET,
                grant_type: 'client_credentials'
            })
        }
    );

    if (!response.ok) {
        throw new Error(`Twitch authentication failed: ${response.status}`);
    }

    const data = await response.json();

    twitchAccessToken = data.access_token;
    twitchTokenExpires = Date.now() + data.expires_in * 1000;

    console.log('Twitch access token obtained.');
}

// Check whether faithreplicant is live
async function checkTwitchStream() {
    if (twitchCheckRunning) return;
    twitchCheckRunning = true;

    try {
        if (
            !twitchAccessToken ||
            Date.now() >= twitchTokenExpires - 60000
        ) {
            await getTwitchToken();
        }

        const response = await fetch(
            `https://api.twitch.tv/helix/streams?user_login=${TWITCH_CONFIG.USERNAME}`,
            {
                headers: {
                    'Client-ID': TWITCH_CONFIG.CLIENT_ID,
                    'Authorization': `Bearer ${twitchAccessToken}`
                }
            }
        );

        if (response.status === 401) {
            twitchAccessToken = null;
            return;
        }

        if (!response.ok) {
            throw new Error(`Twitch API error: ${response.status}`);
        }

        const data = await response.json();

        // Stream is offline
        if (data.data.length === 0) {
            if (lastStreamId !== null) {
                console.log('Twitch stream has ended.');
            }

            lastStreamId = null;
            return;
        }

        const stream = data.data[0];

        // Prevent repeated announcements
        if (stream.id === lastStreamId) return;

        const channel = await client.channels.fetch(
            TWITCH_CONFIG.CHANNEL_ID
        );

        if (!channel || !channel.isTextBased()) {
            console.error('Twitch announcement channel not found.');
            return;
        }

        // Check previous announcements after a bot restart
        const messages = await channel.messages.fetch({
            limit: 100
        });

        const alreadyAnnounced = messages.some(message =>
            message.author.id === client.user.id &&
            message.embeds.some(embed =>
                embed.footer?.text === `twitch | stream ${stream.id}`
            )
        );

        if (alreadyAnnounced) {
            lastStreamId = stream.id;
            return;
        }

        const streamURL = `https://www.twitch.tv/${TWITCH_CONFIG.USERNAME}`;

        const thumbnail = stream.thumbnail_url
            .replace('{width}', '1280')
            .replace('{height}', '720');
        
      // Download and preserve the stream thumbnail
            const thumbnailResponse = await fetch(
                `${thumbnail}?t=${Date.now()}`,
                { signal: AbortSignal.timeout(15000) }
            );

            if (!thumbnailResponse.ok) {
                throw new Error('Failed to download Twitch thumbnail.');
            }

            const thumbnailBuffer = Buffer.from(
           await thumbnailResponse.arrayBuffer()
);

const streamImage = new AttachmentBuilder(
    thumbnailBuffer,
    { name: 'stream-thumbnail.jpg' }
);
        // Create stream announcement embed
        const streamEmbed = new EmbedBuilder()
            .setColor('#000000')
            .setAuthor({ name: 'faithreplicant' })
            .setTitle(stream.title || 'untitled stream')
            .setURL(streamURL)
            .addFields({
                name: 'playing',
                value: stream.game_name || 'just chatting'
            })
            .setImage('attachment://stream-thumbnail.jpg')
            .setFooter({
                text: `twitch | stream ${stream.id}`
            })
            .setTimestamp();

        // Send announcement and mention notification role
        await channel.send({
            content: `♱ faith is now live <@&${TWITCH_CONFIG.ROLE_ID}>\n⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘`,
            embeds: [streamEmbed],
             files: [streamImage],
            allowedMentions: {
                parse: [],
                roles: [TWITCH_CONFIG.ROLE_ID]
            }
        });

        lastStreamId = stream.id;

        console.log(`Twitch announcement sent: ${stream.title}`);

    } catch (error) {
        console.error('Twitch notification error:', error.message);
    } finally {
        twitchCheckRunning = false;
    }
}

// Start Twitch monitoring when the bot comes online
client.once('ready', async () => {
    if (!TWITCH_CONFIG.CLIENT_ID || !TWITCH_CONFIG.CLIENT_SECRET) {
        console.log('Twitch credentials missing. Notifications disabled.');
        return;
    }

    console.log(
        `Twitch notifications enabled for ${TWITCH_CONFIG.USERNAME}.`
    );

    await checkTwitchStream();

    setInterval(
        checkTwitchStream,
        TWITCH_CONFIG.CHECK_INTERVAL
    );
});
// ==========================================================
// TWITCH TEST ANNOUNCEMENT COMMAND
// ==========================================================

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // Only Faith can execute this command
    if (message.author.id !== '649857372847603742') return;

    // Only allow the command in the private testing channel
    if (message.channel.id !== '1534059238870093927') return;

    if (message.content.trim().toLowerCase() !== '!teststream') return;

    try {
        const testEmbed = new EmbedBuilder()
            .setColor('#000000')
            .setAuthor({ name: 'faithreplicant' })
            .setTitle('melina plays elden ring')
            .setURL('https://www.twitch.tv/faithreplicant')
            .addFields({
                name: 'playing',
                value: 'Elden Ring'
            })
            .setImage(
                'https://static-cdn.jtvnw.net/ttv-boxart/512953-600x800.jpg'
            )
            .setFooter({
                text: 'twitch | test announcement'
            })
            .setTimestamp();

        await message.channel.send({
            content: `♱ faith is now live <@&${TWITCH_CONFIG.ROLE_ID}>\n⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘⫘`,
            embeds: [testEmbed],
            allowedMentions: {
                parse: [],
                roles: [],
                users: []
            }
        });

        console.log('Twitch test announcement sent.');

    } catch (error) {
        console.error('Twitch test error:', error.message);
    }
});
// ==========================================================
// 11. BOT LOGIN
// ==========================================================
client.login(CONFIG.TOKEN);

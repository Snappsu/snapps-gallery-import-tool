process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
process.env.NODE_USE_SYSTEM_CA = 1

import {
    readFile,
    writeFile
} from 'node:fs/promises';
import {
    styleText
} from 'node:util';
import {
    openAsBlob
} from 'node:fs';
import mime from 'mime';
import sharp from 'sharp';
import ffmpeg from 'fluent-ffmpeg'


let TAGS_COLUMNS = ['label', 'description', 'category', 'color', 'icon', 'more_info']
let TAG_ALIASES_COLUMNS = ['alias_to', 'tag']
let SETS_COLUMNS = ['slug', 'title', 'desc', 'posts']
let PASSES_COLUMNS = ['slug', 'name', 'hint', 'password']
let POSTS_COLUMNS = ['id', 'title', 'desc', 'notes', 'alt', 'tags', 'rating', 'parent_id', 'file', 'ext', 'mirrors', 'finish_time', 'pass', 'sets', 'accent_color']

class TSV {
    entries = []
    keys = []
    raw = ""
    constructor(RAW) {
        this.raw = String(RAW)
        let lines = this.raw.split('\n')
        lines.forEach((line, index) => {
            if (index == 0) {
                this.keys = line.replace('\r', "").split('\t')
            } else {
                let newEntry = {}
                let dataIn = line.replace('\r', "").split('\t').map(x => x == '' ? null : x)
                this.keys.forEach((key, index) => {
                    newEntry[key] = dataIn[index]
                })
                this.entries.push(newEntry)
            }
        })
    }
    columnCheck(columns) {
        let valid = true
        let missing = []
        columns.forEach(col => {
            if (!this.keys.includes(col)) {
                valid = false
                missing.push(col)
            }
        });
        if (missing.length > 0) logError(`TSV is missing columns: ${missing}`)
        else logSuccess(`file has all needed columns`)
        return valid
    }
}

class GalleryServer {
    host = process.env.GALLERY_ADDRESS
    key1 = process.env.GALLERY_KEY_1
    key2 = process.env.GALLERY_KEY_2
    key3 = process.env.GALLERY_KEY_3

    async createPost(POST_DATA,dry=false) {

        let accent_color = POST_DATA.accent_color == "" ? null : POST_DATA.accent_color
        let alt = POST_DATA.alt == "" ? null : POST_DATA.alt
        let desc = POST_DATA.desc == "" ? null : POST_DATA.desc
        let file = await openAsBlob(POST_DATA.file, {
            type: mime.getType(POST_DATA.file)
        })
        let thumbnail = new Blob([await generateThumbnail(POST_DATA.file)],{type:"image/webp"})
        let finish_time = POST_DATA.finish_time == "" ? null : POST_DATA.finish_time
        let mirrors = POST_DATA.mirrors == "" ? "[]" : POST_DATA.mirrors
        let notes = POST_DATA.notes == "" ? null : POST_DATA.notes
        let parent_id = POST_DATA.parent_id == "" ? null : POST_DATA.parent_id
        let rating = POST_DATA.rating == "" ? null : POST_DATA.rating
        let sets = POST_DATA.sets == "" ? null : POST_DATA.sets
        let tags = POST_DATA.tags == "" ? null : POST_DATA.tags
        let title = POST_DATA.title == "" ? null : POST_DATA.title

        const url = `${this.host}/api/upload`;
        const form = new FormData();
        if (accent_color) form.append('accent_color', accent_color);
        if (alt) form.append('alt', alt);
        if (desc) form.append('description', desc);
        form.append('file', file);
        form.append('thumbnail', thumbnail);
        if (finish_time) form.append('finish_time', finish_time);
        if (mirrors) form.append('mirrors', mirrors);
        if (notes) form.append('notes', notes);
        if (parent_id) form.append('parent_id', parent_id);
        form.append('rating', rating);
        if (sets) form.append('sets', sets);
        if (tags) form.append('tags', tags);
        if (title) form.append('title', title);

        const options = {
            method: 'POST',
            headers: {
                key1: this.key1,
                key2: this.key2,
                key3: this.key3
            }
        };

        options.body = form;

        if(dry){
            console.log(url, options)
        }
        else {
        try {
            const response = await fetch(url, options);
            const data = await response.json();
            console.log(data);
            logSuccess(`post '${POST_DATA.id}' successfully posted!`)
        } catch (error) {
            console.error(error);
        }
        }
        
    }

}

// main function stuffs
let command = process.argv[2]
switch (command) {

    case "validateFiles":
        await validateFiles()
        break;

    case "dry":
        await importData(true)
        break;

    case "wet":
        await importData()
        break;

    default:
        logError("invalid command!")
        break;

}

async function importData(dry=false) {
    let gallery = new GalleryServer()

    // posts
    let postsFile = await readFile("./POSTS.tsv", "utf-8");

    // has proper columns
    let postsTSV = new TSV(postsFile)

    let posts = postsTSV.entries
    posts.sort(postDateCompare)

    // create map of old to new ids
    let postMap = new Map()
    for (let index = 0; index < posts.length; index++) {
        const post = posts[index];
        postMap.set(post.id, index)
    }

    // go through again for parents
    for (let index = 0; index < posts.length; index++) {
        const post = posts[index];
        if (post.parent_id != null) {
            post.parent_id = Number(postMap.get(post.parent_id)) - index
            //console.log(`POST ${post.id}(${index}) new parent linked ${post.parent_id}`)
        }

    }

    for (let index = 0; index < posts.length; index++) {
        const post = posts[index];
        await gallery.createPost(post,dry)

    }
}

async function validateFiles() {
    let valid = true
    console.log("validating files...")
    try {
        // === TAGS ===
        console.log("checking tags...")

        // file exists
        let tagsFile = null
        try {
            tagsFile = await readFile("./TAGS.tsv", "utf-8");
            logSuccess("TAGS.tsv found and readable!")
        } catch (error) {
            valid = false
            logError(error.message)
        }

        // has proper columns
        let tagsTSV = new TSV(tagsFile)
        if (!tagsTSV.columnCheck(TAGS_COLUMNS)) valid = false

        // check if post files exist
        let tagID = ''
        try {
            for (let index = 0; index < tagsTSV.entries.length; index++) {
                const entry = tagsTSV.entries[index];
                tagID = entry.label
                if (entry.icon) {
                    let tagIcon = await readFile(`./${entry.icon}`)
                }

            }
            logSuccess("all tags have valid icon!")
        } catch (error) {
            valid = false
            logError(`error with tag '${tagID}': ${error.message}`)
        }

        // === TAG ALIAS ===
        console.log("checking tag aliases...")

        // file exists
        let tagAliasesFile = null
        try {
            tagAliasesFile = await readFile("./TAG_ALIASES.tsv", "utf-8");
            logSuccess("TAG_ALIASES.tsv found and readable!")
        } catch (error) {
            valid = false
            logError(error.message)
        }

        // has proper columns
        let tagAliasesTSV = new TSV(tagAliasesFile)
        if (!tagAliasesTSV.columnCheck(TAG_ALIASES_COLUMNS)) valid = false

        // === SETS ===
        console.log("checking sets...")

        // file exists
        let setsFile = null
        try {
            setsFile = await readFile("./SETS.tsv", "utf-8");
            logSuccess("SETS.tsv found and readable!")
        } catch (error) {
            valid = false
            logError(error.message)
        }

        // has proper columns
        let setsTSV = new TSV(setsFile)
        if (!setsTSV.columnCheck(SETS_COLUMNS)) valid = false

        // === PASSES ===
        console.log("checking passes...")

        // file exists
        let passesFile = null
        try {
            passesFile = await readFile("./PASSES.tsv", "utf-8");
            logSuccess("PASSES.tsv found and readable!")
        } catch (error) {
            valid = false
            logError(error.message)
        }

        // has proper columns
        let passesTSV = new TSV(passesFile)
        if (!passesTSV.columnCheck(PASSES_COLUMNS)) valid = false

        // === POSTS ===
        console.log("checking posts...")

        // file exists
        let postsFile = null
        try {
            postsFile = await readFile("./POSTS.tsv", "utf-8");
            logSuccess("POSTS.tsv found and readable!")
        } catch (error) {
            valid = false
            logError(error.message)
        }

        // has proper columns
        let postsTSV = new TSV(postsFile)
        if (!postsTSV.columnCheck(POSTS_COLUMNS)) valid = false

        // check if post files exist
        let postID = ''
        try {
            let mediaValid = true
            for (let index = 0; index < postsTSV.entries.length; index++) {
                const entry = postsTSV.entries[index];
                postID = entry.id
                try {
                    let postMedia = await readFile(`./${entry.file}`)
                } catch (error) {
                    valid = false
                    mediaValid = false
                    logError(`error with post '${postID}': ${error.message}`)
                }
            }
            if (mediaValid) logSuccess("all posts have valid files!")
        } catch (error) {
            valid = false
        }

        if (!valid) throw "something went wrong!"
        logSuccess("everything looks good!")
        return true
    } catch (error) {
        console.error(error)
        return false
    }
}

function logWarn(msg, body = null) {
    console.log(styleText('yellow', `⚠️ ${msg}`));
}

function logError(msg, body = null) {
    console.log(styleText('red', `🛑 ${msg}`));
}

function logSuccess(msg, body = null) {
    console.log(styleText('green', `✅ ${msg}`));
}

// thumbnail debugging
async function generateThumbnails() {
    let thumb = await generateThumbnail("test.png")
    await writeFile("image-thumb.webp",thumb)
    thumb = await generateThumbnail("test.webm")
    await writeFile("video-thumb.webp",thumb)
    console.log(thumb)
}

async function generateThumbnail(inputPath) {
    console.log(inputPath,mime.getType(inputPath))
    //if image
    if (mime.getType(inputPath).split("/")[0]=="image") {
        try {
            let data = await sharp(inputPath,{animated:true})
            .resize(null, 148, {
                fit: 'cover', // Crops to fill exact dimensions; use 'inside' to prevent cropping
                position: 'attention', // Automatically focuses on the most interesting part of the image
            })
            .webp({
                quality: 80
            }) 
            .toBuffer();
        return data
        } catch (error) {
            let data = await sharp(inputPath,{animated:false})
            .resize(null, 148, {
                fit: 'cover', // Crops to fill exact dimensions; use 'inside' to prevent cropping
                position: 'attention', // Automatically focuses on the most interesting part of the image
            })
            .webp({
                quality: 80
            }) 
            .toBuffer();
        return data
        }
    }
    //if video
    else if (true) {
        return videoToGif(inputPath)
    }
}

async function videoToGif(input) {
let convert = (input)=>{return new Promise((resolve, reject) => {
    logWarn(`converting video '${input}' to webp`)   
    ffmpeg(input)
    .noAudio() // Equivalent to -an (WebP does not support audio)
  .videoCodec('libwebp')
  .videoFilters([
    'fps=15', // Sets frame rate (15-20 fps balances smoothness and size)
    'scale=480:-2:flags=lanczos' // Scales width to 480px, auto-calculates even height
  ])
  .outputOptions([
    '-lossless 0',         // 0 for lossy (smaller files), 1 for lossless
    '-compression_level 6',// 0-6 (6 gives best compression at the cost of encode speed)
    '-q:v 75',             // Quality from 0-100 (75 is a solid default)
    '-loop 0'              // 0 = infinite loop (FFmpeg defaults to 1 play otherwise)
  ])
  
  .on('end', () => resolve('output.webp'))
  .on('error', (err) => reject(err))
  .save('output.webp');
   
});}
 
 console.log(await convert(input))

 logSuccess("done!")  
 

 let file = await readFile("output.webp")
  return file
}


function postDateCompare(a, b) {
    if (a.finish_time < b.finish_time) {
        return -1;
    } else if (a.finish_time > b.finish_time) {
        return 1;
    }
    // a must be equal to b
    return 0;

}
For now, there is no on-site GUI for this stuff, so everything will be done via API requests. Personally, I use [Bruno](https://www.usebruno.com/).

# Prerequisite TSVs

## Tags
You don't need to do every tag as the site will automatically create tags when needed (though you would have to add the optional data later).
| label | description (optional) | category (optional) | color (optional) | icon (optional) | more_info (optional) |
| - | - | - | - | - | - |
| what the user will type in for the tag (URL-safe) | short description | slug for the category (URL-safe) | hex color for tag (in embed) | relative link to image (for embed) | link to more info |

## Tag Aliases
Mayhaps your posts' tags are coming from e6 and you would like to alias them. That's what this part is for. For example, on e6 my sona is tagged as `snapps_(snapps)`. Here, I would make that tag __alias to__ `snapps_(sona)`.

| alias_to | tag |
| - | - |
| 'label' the alias belongs to | incoming tag |

##  Sets

| slug | title | desc | posts
| - | - | - | - 
| slug for the set | proper name | description ig | comma-separated list of ids that the set contains

## Passes
Passes are the way to 'gate' stuff behind a password. It's not meant to be airtight and bulletproof.

| slug | name | hint | password |
| - | - | - | - |
| slug for the pass | proper name | hint for the user on where to get the pass | actual password for the content |

Maybe one day i'll add per-post passwords somehow...

## Posts
Now for the juicy stuffs.

| id | name (optional) | desc (optional) | artist_notes (optional) | tags (optional) | rating | parent_id (optional) | file | ext | mirrors (optional) | finish_time (optional) | pass (optional) |
| - | - | - | - | - | - | - | - | - | - | - | - |
| unique id for post | name of piece | post desc (likely from social media) | any other notes you wanna add | comma-separated list of tags | rating (0 = general, 1 = questionable/mature, 2 = explicit/adult) | post's (singular) parent | relative addr to file | file ext | comma-separated list of post mirrors | time piece was finished/first posted (in ms from epoch) | pass slug |

The `id` here is purely for organizational stuff and will not be use by the website in anyway that matters to you*

If no tags are provided, the site will add `tagme` as a tag

If a `finish_time` is supplied, then it will add the year as a tag (this will not block the site from adding a `tagme` tag)

*: What it will do—it being the import tool—is use the `id` to set up things like `parent_ids` before posting

# Posty Birb

The load-bearing software of this tool. Find it [here](https://github.com/mvdicarlo/postybirb).


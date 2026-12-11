import{t as e}from"./supabase-CMlXKHKl.js";import{n as t,t as n}from"./queryCache-Cpg9VpyR.js";var r=6e4,i=null,a=0,o=3e5;function s(){return i}async function c({category:t,level:n,search:r,status:s=`published`}={},c=!1){let l=!t&&!n&&!r&&s===`published`;if(l&&!c&&i&&Date.now()-a<o)return i;let u=e.from(`acad_courses`).select(`
      id, title, slug, description, short_description, category, level,
      duration, price, is_free, image_url, status, featured, free_preview_lessons, created_at,
      instructor:instructor_id (id, full_name, avatar_url)
    `).eq(`status`,s);t&&(u=u.eq(`category`,t)),n&&(u=u.eq(`level`,n)),r&&(u=u.ilike(`title`,`%${r}%`)),u=u.order(`created_at`,{ascending:!1});let{data:d,error:f}=await u;if(f){if(i)return i;throw f}let p=d;return l&&(i=p,a=Date.now()),p}function l(t){return n(`course:${t}`,async()=>{let{data:n,error:r}=await e.from(`acad_courses`).select(`
          id, title, slug, description, short_description, category, level,
          duration, price, is_free, image_url, status, featured, free_preview_lessons,
          what_you_learn, requirements, target_audience,
          instructor:instructor_id (id, full_name, avatar_url),
          modules:acad_modules (
            id, title, description, sort_order,
            lessons:acad_lessons (
              id, title, content, duration, video_url, sort_order, status,
              transcript, transcript_status,
              resources:acad_resources (id, title, type, file_url, file_size)
            )
          )
        `).eq(`slug`,t).single();if(r)throw r;return n},r)}async function u(n){let{data:r,error:i}=await e.from(`acad_courses`).insert(n).select().single();if(i)throw i;return t(`course:`),r}async function d(n,r){let{data:i,error:a}=await e.from(`acad_courses`).update(r).eq(`id`,n).select().single();if(a)throw a;return t(`course:`),i}async function f(n,r,i=``){let{data:a}=await e.from(`acad_modules`).select(`sort_order`).eq(`course_id`,n).order(`sort_order`,{ascending:!1}).limit(1),o=(a?.[0]?.sort_order||0)+1,{data:s,error:c}=await e.from(`acad_modules`).insert({course_id:n,title:r,description:i,sort_order:o}).select().single();if(c)throw c;return t(`course:`),s}async function p(n){let{error:r}=await e.from(`acad_modules`).delete().eq(`id`,n);if(r)throw r;t(`course:`)}async function m(n,r){let{data:i}=await e.from(`acad_lessons`).select(`sort_order`).eq(`module_id`,n).order(`sort_order`,{ascending:!1}).limit(1),a=(i?.[0]?.sort_order||0)+1,{data:o,error:s}=await e.from(`acad_lessons`).insert({module_id:n,title:r,sort_order:a,status:`draft`}).select().single();if(s)throw s;return t(`course:`),o}async function h(n,r){let{data:i,error:a}=await e.from(`acad_lessons`).update(r).eq(`id`,n).select().single();if(a)throw a;return t(`course:`),i}async function g(n){let{error:r}=await e.from(`acad_lessons`).delete().eq(`id`,n);if(r)throw r;t(`course:`)}export{p as a,c,g as i,d as l,m as n,s as o,f as r,l as s,u as t,h as u};
// Character n-gram nearest-prototype classifier with feedback from user labels.
const types=['认知成长','AI 学习','作品展示','信息差','生活观察','副业实践'];
const samples=[
'成长认知|为什么总是在意别人|人际关系与边界|焦虑和内耗|如何提升自己|学习方法|试错与复盘|自我管理|注意力与精力|拒绝讨好|主动争取机会|决策和选择困难|改变思维习惯|人生经验与道理|自信和勇气|如何克服拖延|情绪管理',
'AI学习|用AI写代码|AI工具教程|提示词prompt|大模型对比|如何和AI对话|训练智能体|Claude Code|ChatGPT|Gemini|AI工作流|Codex|Vibe Coding|编程入门|部署踩坑教程|如何用AI做网页|Antigravity|人工智能使用心得',
'作品展示|我做了一个网页|我的新作品|做了个小游戏|设计稿|独立开发网站上线|做出自己的产品|互动网站|演示我的小程序|作品集|新项目发布|创作过程|设计的海报|做了一个App|开发了一款工具|自制网页|上线啦',
'信息差|资源分享|免费工具合集|宝藏网站推荐|实习渠道|哪里找机会|读书清单|教程汇总|信息来源|分享几个平台|工具推荐|如何找到资料|好用的软件|免费资源|求职渠道|获取信息|福利与优惠|找实习',
'生活观察|日常随笔|我的一天|食堂和宿舍|周末旅行|大学生活|朋友和我|看完电影|今天路上|随手记录|散步|咖啡馆|室友|偶遇|观察日记|最近在读|街头|生活碎片|下雨的夜晚|遇到一个人|今天的心情',
'副业实践|接单报价|第一个客户|定制建站|如何变现|一对一陪跑|付费咨询|试教反馈|运营复盘|涨粉记录|引流私域|商业合作|做自媒体|流量分析|产品定价|接到第一单|赚钱收入|我的第一桶金|创业项目|小红书运营|第一笔订单|粉丝增长'];
function vector(s){
 const v=new Map();
 for(const w of s.toLowerCase().match(/[a-z0-9]+|[\u3400-\u9fff]+/g)||[]){
 if(/^[a-z0-9]/.test(w)){v.set(w,1.6);continue}
 for(let n=1;n<=3;n++)for(let i=0;i<=w.length-n;i++)v.set(w.slice(i,i+n),[0,.27,1,1.3][n])
 }return v
}
const norm=v=>Math.sqrt([...v.values()].reduce((s,n)=>s+n*n,0))||1;
function similarity(a,b){let dot=0;for(const [k,v] of b)dot+=v*(a.get(k)||0);return dot/(norm(a)*norm(b))}
const training=samples.map(s=>s.split('|').map(vector));
function classify(title,idea,items=[]){
 const a=vector(title),b=vector(idea.slice(0,300));
 let best=0,score=0;
 training.forEach((group,i)=>{
 const extra=items.filter(x=>x.manual&&!x.deleted&&x.type===types[i]).slice(-40).map(x=>vector(x.title));
 const hits=group.concat(extra).map((v,j)=>(similarity(a,v)+.35*similarity(b,v))*(j>=group.length?1.25:1)).sort((x,y)=>y-x);
 const n=hits[0]+hits[1]*.35+hits[2]*.18;
 if(n>score){best=i;score=n}
 });return types[best]
}

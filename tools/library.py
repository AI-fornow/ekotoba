"""Build curated OpenJLPT data offline, or stage a reviewed update. Python 3.10+, stdlib only."""
import argparse,bz2,hashlib,json,re,urllib.request
from pathlib import Path
from collections import Counter

root=Path(__file__).resolve().parents[1]
lib=root/'library'
def read(p): return json.loads(p.read_text(encoding='utf-8'))
def save(p,obj): p.write_text(json.dumps(obj,ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
def check(ok,msg):
    if not ok:raise ValueError(msg)

def fetch(url):
    with urllib.request.urlopen(url,timeout=60) as response:return response.read()

def stage(out,ref,src):
    """Only fetch expected text resources. Do not overwrite the reviewed snapshot."""
    out.mkdir(exist_ok=False,parents=True)
    if ref=='main':
        ref=json.loads(fetch('https://api.github.com/repos/evanclan/OpenJLPT/commits/main'))['sha']
    check(re.fullmatch('[0-9a-f]{40}',ref),'需要 40 位 Git commit')
    base='https://raw.githubusercontent.com/evanclan/OpenJLPT/'+ref+'/'
    meta=json.loads(fetch(base+'data/json/meta.json'))
    save(out/'meta.json',meta)
    check(meta['license']=='CC-BY-SA-4.0','新授权待检查')
    for name in ['NOTICE.md','LICENSE']:
        raw=fetch(base+name)
        (out/name).write_bytes(raw)
        check(raw==(lib/'licenses'/name).read_bytes(),name+' 已变化，请核对后再导入')
    issues=[];old_ids=set();sample={}
    for group in ('vocab','grammar'):
        new={}
        for level in ['n5','n4']:
            batch=json.loads(fetch(base+'data/json/'+group+'/'+level+'.json'))
            for v in batch:
                new[v['id']]=v
                if group=='vocab':
                    for s in v.get('examples',[]):sample[v['id'],s['tatoeba_id']]=s
        old_ids={a['id'] for a in src[group]}
        for item in src[group]:
            curr=new.get(item['id'])
            if not curr:
                issues.append([group,item['id'],'missing']);continue
            fields=['word','reading','jmdict_id','level'] if group=='vocab' else ['pattern','formation','level']
            if any(item[k]!=curr[k] for k in fields) or (group=='grammar' and curr['examples'][0]['ja']!=item['ja']):
                issues.append([group,item['id'],'check translation', {k:curr[k] for k in fields}]);continue
            if group=='vocab':item.update(romaji=curr['romaji'],pos=curr['pos'])
            else:item['ruby']=curr['examples'][0].get('furigana') or ''
        for k in sorted(new.keys()-old_ids):issues.append([group,k,'new entry',new[k].get('word') or new[k]['pattern']])
    names={}
    wanted={a['id'] for a in src['examples']}
    path='https://downloads.tatoeba.org/exports/per_language/jpn/jpn_sentences_detailed.tsv.bz2'
    with urllib.request.urlopen(path,timeout=90) as response, bz2.open(response,'rt',encoding='utf8') as rows:
        for row in rows:
            i,lang,ja,owner,*_=row.split('\t')
            if lang=='jpn' and int(i) in wanted:names[int(i)]=(ja,owner)
    for x in src['examples']:
        ex=sample.get((x['word_id'],x['id']),{})
        if ex.get('ja')!=x['ja'] or names.get(x['id'])!=(x['ja'],x['author']):
            issues.append(['example',x['id'],'check source and contributor'])
        else:x['ruby']=ex.get('furigana') or ''
    src['commit']=ref
    save(out/'review.json',issues)
    save(out/'candidate.json',src)
    print(ref,len(issues),'处变化，待核对。未改动本地已审定词库。')

def formation(s):
    names={'Verb-nai stem':'动词ない形去ない','Verb-nai':'动词ない形','Verb-dict':'动词辞书形',
           'Verb-plain':'动词普通形','Verb-stem':'动词ます形去ます','Verb-volitional':'动词意志形',
           'Verb-ta':'动词た形','Verb-te':'动词て形','Verb-ba':'动词ば形',
           'i-Adj stem':'い形容词去い','i-Adj-ku':'い形容词改く','i-Adj':'い形容词','na-Adj':'な形容词词干',
           'Noun':'名词','Sentence':'句子','Question word':'疑问词','plain':'普通体',
           'Group 1':'五段','Group 2':'一段','final u':'词尾う段','→ e':'→ え段','→ o':'→ お段',
           'short form':'缩略式','receiver':'接受者','giver':'给予者','quantity':'数量','number + counter':'数词 + 量词'}
    for a,b in names.items():s=s.replace(a,b)
    return s.replace('动词辞书形 / 动词た形 / 名词 + の + ために','动词辞书形 + ために / 名词 + の + ために')

def build(src):
    check(src['license']=='CC BY-SA 4.0' and re.fullmatch('[0-9a-f]{40}',src['commit']),'授权或版本缺失')
    vocab,grammar,ex=src['vocab'],src['grammar'],src['examples']
    def unique(a):return len(a)==len(set(a))
    for group in [vocab,grammar,ex]:
        check(group and unique([w['id'] for w in group]),'重复 ID')
        check(all(re.search('[一-龥]',w['zh']) for w in group),'中文字段缺失')
    check(unique([(w['word'],w['reading']) for w in vocab]),'重复词和读音')
    check(unique([x['ja'] for x in grammar+ex]),'重复句子')
    wordmap={w['id']:w for w in vocab}
    for w in vocab:
        check(w['word'] and re.fullmatch('[ぁ-ゖァ-ヶー]+',w['reading']) and w['jmdict_id'] and w['level'] in ['N4','N5'],w['id'])
    for x in ex:
        w=wordmap[x['word_id']]
        check(w['word'] in x['ja'] and x['author'] not in ('','\\N','unknown') and type(x['id'])==int,x['id'])
        x['level']=w['level']
    fixes=read(lib/'ruby.json')
    for x in ex:
        x['ruby']=fixes.get(str(x['id']),x['ruby'])
    for x in grammar+ex:
        check(not re.search('[一-龥]',re.sub(r'\{[^{}]+\}','',x['ruby'] or x['ja'])),'缺注音 '+x['ja'])
        check(x['level'] in ['N4','N5'] and x['ja'].strip(),x['id'])
        check(not x['ruby'] or re.sub(r'\{([^|]+)\|[^}]+\}',r'\1',x['ruby'])==x['ja'],x['ja'])
    for g in grammar:
        g['pattern']=re.sub('（[a-z /-]+）','',g['pattern'])
        g['formation']=formation(g['formation'])
        check(g['note'] and g['pattern'] and not re.search('[a-zA-Z]',g['formation']),g['formation'])
    data=json.dumps(src,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    out=root/'data'/'library.js'
    out.write_text('/* OpenJLPT contributors et al. | CC BY-SA 4.0 | see library/ */\nwindow.JP_LIBRARY='+data+';\n',encoding='utf-8',newline='\n')
    for group in [vocab,grammar,ex]: print(len(group),dict(Counter(a['level'] for a in group)))
    print('sha256',hashlib.sha256(out.read_bytes()).hexdigest())

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--stage',type=Path,help='新建候选更新目录，需联网')
    parser.add_argument('--ref',default='main')
    opt=parser.parse_args()
    source=read(lib/'entries.json')
    if opt.stage:stage(opt.stage,opt.ref,source)
    else:build(source)

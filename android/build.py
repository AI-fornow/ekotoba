"""Build with JDK 17+ and local Android SDK. Keep the signing folder private."""
import os,sys,secrets,subprocess,zipfile,shutil,tempfile
from pathlib import Path
p=Path(__file__).resolve().parent
sdk=Path(os.environ.get('ANDROID_HOME',r'D:\Android\Sdk'))
bt=sdk/'build-tools'/'36.0.0'
jar=sdk/'platforms'/'android-37.0'/'android.jar'
out=Path(sys.argv[1]).resolve()
keys=Path(sys.argv[2]).resolve()
keys.mkdir(exist_ok=True,parents=True)
os.environ['ANDROID_USER_HOME']=str(keys)
def run(*cmd):subprocess.run([str(x) for x in cmd],check=True)
ks=keys/'shiomi.p12'
pwd=keys/'pass.txt'
if not ks.exists():
 if not pwd.exists():pwd.write_text(secrets.token_urlsafe(32),encoding='ascii')
 run('keytool','-genkeypair','-storetype','PKCS12','-keystore',ks,'-storepass:file',pwd,'-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=Shiomi Local','-alias','shiomi')
with tempfile.TemporaryDirectory(dir=keys.parent) as temp:
 os.chdir(temp)
 for name in ('classes','res/drawable','assets'):Path(name).mkdir(parents=True)
 Path('res/drawable-nodpi').mkdir()
 for layer in ['fox','sky']:
  shutil.copy(p.parent/('assets/icons/'+layer+'.png'),'res/drawable-nodpi/'+layer+'.png')
 Path('res/drawable/icon.xml').write_text('<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@drawable/sky"/><foreground android:drawable="@drawable/fox"/></adaptive-icon>',encoding='utf8')
 shutil.copy(p.parent/'dist/ekotoba-standalone.html','assets/index.html')
 run(bt/'aapt2.exe','compile','--dir','res','-o','res.zip')
 run(bt/'aapt2.exe','link','-I',jar,'--manifest',p/'AndroidManifest.xml','-A','assets','-o','unsigned.apk','res.zip')
 run('javac','-encoding','UTF-8','-source','8','-target','8','-bootclasspath',str(jar)+os.pathsep+str(bt/'core-lambda-stubs.jar'),'-d','classes',p/'Main.java')
 run('java','-cp',bt/'lib/d8.jar','com.android.tools.r8.D8','--min-api','26','--lib',jar,'--output','.',*Path('classes').rglob('*.class'))
 with zipfile.ZipFile('unsigned.apk','a') as z:z.write('classes.dex',compress_type=zipfile.ZIP_DEFLATED)
 run(bt/'zipalign.exe','-f','4','unsigned.apk','aligned.apk')
 sign=['java','-jar',bt/'lib/apksigner.jar']
 run(*sign,'sign','--ks',ks,'--ks-pass','file:'+str(pwd),'--v4-signing-enabled','false','--out','app.apk','aligned.apk')
 run(*sign,'verify','--verbose','app.apk')
 run(bt/'zipalign.exe','-c','4','app.apk')
 with zipfile.ZipFile('app.apk') as z:
  assert z.testzip()==None and z.read('assets/index.html')==Path('assets/index.html').read_bytes()
 shutil.copy('app.apk',out)
 os.chdir(p)

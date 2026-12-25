from PIL import Image
Image.MAX_IMAGE_PIXELS=None
import numpy as np,cv2,os
a=cv2.cvtColor(cv2.imread('/home/claude/dem/shadedrelief.jpg'),cv2.COLOR_BGR2GRAY)
a=cv2.copyMakeBorder(a,0,0,200,200,cv2.BORDER_WRAP)
s=cv2.resize(a,None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA);b=cv2.resize(cv2.GaussianBlur(s,(0,0),4),(a.shape[1],a.shape[0]),interpolation=cv2.INTER_CUBIC)
d=a.astype('int16')-b.astype('int16');d=np.clip(128+d*2.1,0,255).astype('uint8')[:,200:-200]
print('std',d.std())
for w in(8192,6144):
    o=cv2.resize(d,(w,w//2),interpolation=cv2.INTER_AREA)
    for q in(60,75):
        cv2.imwrite(f'r{w}_{q}.jpg',o,[cv2.IMWRITE_JPEG_QUALITY,q]);print(w,q,os.path.getsize(f'r{w}_{q}.jpg'))
    cv2.imwrite(f'r{w}.webp',o,[cv2.IMWRITE_WEBP_QUALITY,60]);print(w,'webp',os.path.getsize(f'r{w}.webp'))
o=cv2.imread('r8192_60.jpg');cv2.imwrite('c.png',o[1050:1450,5450:6250])

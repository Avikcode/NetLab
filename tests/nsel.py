from h import session
def body(pg,errs):
    pg.click('#demo');pg.wait_for_timeout(300)
    pg.evaluate("()=>{S.t=[{x:100,y:70,s:'inside note'},{x:300,y:400,s:'outside note'},{x:150,y:330,s:'two\\nlines'}];draw()}")
    r=pg.evaluate("(()=>{const b=$('#net').getBoundingClientRect();return [b.left,b.top]})()");L,T=r
    # box from (10,50) to (260,360) in svg coords: includes PC1(80,100),PC2(80,280),SW(210,190), notes 0 and 2
    pg.mouse.move(L+10,T+40);pg.mouse.down();pg.mouse.move(L+120,T+200);pg.mouse.move(L+270,T+370);pg.mouse.up()
    print('sel',pg.evaluate("[[...sel],[...selN]]"))
    pg.screenshot(path='n1.png')
    b=pg.locator('#net g[data-id="1"]').bounding_box()
    pg.mouse.move(b['x']+b['width']/2,b['y']+12);pg.mouse.down();pg.mouse.move(b['x']+b['width']/2+60,b['y']+52,steps=5);pg.mouse.up()
    print('after dev drag',pg.evaluate("JSON.stringify([S.d.slice(0,3).map(d=>[d.x,d.y]),S.t.map(n=>[n.x,n.y])])"))
    # drag by a note
    nb=pg.locator('#net [data-t="0"]').bounding_box()
    pg.mouse.move(nb['x']+nb['width']/2,nb['y']+nb['height']/2);pg.mouse.down();pg.mouse.move(nb['x']+nb['width']/2-30,nb['y']+nb['height']/2+30,steps=5);pg.mouse.up()
    print('after note drag',pg.evaluate("JSON.stringify([S.d.slice(0,3).map(d=>[d.x,d.y]),S.t.map(n=>[n.x,n.y])])"))
    pg.screenshot(path='n2.png')
    # copy / paste
    pg.keyboard.press('Control+c');pg.keyboard.press('Control+v');pg.wait_for_timeout(100)
    print('after paste',pg.evaluate("[S.d.length,S.t.length,[...selN]]"))
    pg.keyboard.press('Delete');print('after delete',pg.evaluate("[S.d.length,S.t.length,S.t.map(n=>n.s)]"))
    pg.keyboard.press('Control+z');print('undo',pg.evaluate("[S.d.length,S.t.length]"))
    # single note click still edits
    pg.mouse.click(L+700,T+500);pg.keyboard.press('Control+a');print('ctrl+a',pg.evaluate("[sel.size,selN.size]"))
    pg.keyboard.press('Delete');print('delete all',pg.evaluate("[S.d.length,S.t.length]"),errs)
session(body)

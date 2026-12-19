extends Node2D
var r = preload("res://run.gd").new()
var buttons = []
var elapsed = 0.0
var clock = 0
const SAVE = "user://ember.cfg"
const GOLD = Color("ffc376")
const ICE = Color("87e7d0")

func _ready():
	var cfg = ConfigFile.new()
	if cfg.load(SAVE)==OK and cfg.has_section("run"):
		for key in cfg.get_section_keys("run"):
			r.set(key,cfg.get_value("run",key))
	for i in 8:
		var b = Button.new()
		b.position=Vector2(568,100+i*53)
		b.size=Vector2(300,44)
		b.pressed.connect(act.bind(i))
		b.add_theme_color_override("font_color",ICE if i<4 else GOLD)
		add_child(b)
		buttons.append(b)
	refresh()

func save_run():
	var cfg = ConfigFile.new()
	for key in ["stage","hp","gold","blade","charge","forge","cast","power","bounty","embers"]:
		cfg.set_value("run",key,r.get(key))
	cfg.save(SAVE)

func _exit_tree():
	save_run()

func act(i):
	match i:
		0: r.hit(r.damage()*0.45)
		1: r.flare()
		2: r.buy()
		3: r.forge = !r.forge
		4: r.cast = !r.cast
		5:
			if r.points()>0: r.power+=1
		6:
			if r.points()>0: r.bounty+=1
		7: r.rekindle()
	refresh()
	if i==7: save_run()

func _process(delta):
	elapsed+=delta
	while elapsed>=0.1:
		elapsed-=0.1
		r.tick()
		clock+=1
		if clock%50==0: save_run()
		refresh()
	queue_redraw()

func refresh():
	var labels=["Strike   /   +45% of DPS","Flare   /   8x    %.1f / 10"%r.charge,"Blade %d   /   %s gold"%[r.blade,num(r.price())],"Auto forge    "+("ON" if r.forge else "OFF"),"Flare on bosses    "+("ON" if r.cast else "OFF"),"Force %d    /    +22%% damage"%r.power,"Bounty %d    /    +32%% gold"%r.bounty,"Rekindle   /   +%d embers"%r.reward() if r.reward() else "Rekindle after stage 30"]
	var locks=[false,r.charge<10,r.gold<r.price(),false,false,r.points()<1,r.points()<1,r.reward()<1]
	for i in 8:
		buttons[i].text=labels[i]
		buttons[i].disabled=locks[i]

func num(x):
	if x<10000: return str(int(ceil(x)))
	var e=floor(log(x)/log(10))
	return "%.2fe%d"%[x/pow(10,e),e]

func label_at(x,y,s,n,c):
	draw_string(ThemeDB.fallback_font,Vector2(x,y),s,HORIZONTAL_ALIGNMENT_LEFT,-1,n,c)

func _draw():
	draw_rect(Rect2(0,0,900,560),Color("101526"))
	draw_rect(Rect2(535,0,365,560),Color("1b2238"))
	label_at(35,49,"E M B E R W A K E",23,GOLD)
	label_at(35,91,"STAGE  %d     /     %s"%[r.stage,"Crown of Cinders" if r.boss() else ["Mistling","Coal Eye","Thorn Wisp"][r.stage%3]],20,ICE)
	label_at(568,48,"%s gold    /    %d skill points"%[num(r.gold),r.points()],19,GOLD)
	label_at(568,77,"%d embers    /    +%d%% permanent DPS"%[r.embers,r.embers*25],16,ICE)
	var t=Time.get_ticks_msec()/1000.0
	for i in 55:
		draw_circle(Vector2(30+i*73%470,125+fmod(i*43+t*9,250)),1.4,Color("53627e"))
	var center=Vector2(265,250+sin(t*3)*7)
	var col=GOLD if r.boss() else [ICE,Color("fe867e"),Color("b59aff")][r.stage%3]
	var rad=91 if r.boss() else 66
	for i in 12:
		var v=Vector2.RIGHT.rotated(t*0.3+i*TAU/12)
		draw_colored_polygon(PackedVector2Array([center+v*rad*1.38,center+v.rotated(.24)*rad*.8,center+v.rotated(-.24)*rad*.8]),col)
	draw_circle(center,rad,col)
	draw_circle(center,rad-5,Color("222843"))
	draw_circle(center,28,col)
	draw_circle(center+Vector2(sin(t)*9,0),13,Color("101526"))
	draw_rect(Rect2(35,398,460,9),Color("303952"))
	draw_rect(Rect2(35,398,460*r.hp/r.health(),9),col)
	label_at(35,439,"%s / %s HP       %s DPS"%[num(r.hp),num(r.health()),num(r.damage())],20,Color.WHITE)
	label_at(35,495,"Every tenth enemy grants a skill point.",16,ICE)
	label_at(35,522,"Rekindling resets gear, gold, skills and stage.",16,GOLD)

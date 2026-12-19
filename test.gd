extends SceneTree
func _init():
	for active in [false,true]:
		var r = preload("res://run.gd").new()
		r.forge = true
		r.cast = true
		for i in 36000:
			if active and i%5 == 0:
				r.hit(0.45*r.damage())
			r.tick()
			if r.points()>0:
				r.power+=1
				print(active," stage ",r.stage," at ",(i+1)*0.1)
			if r.reward()>=1:
				break
		assert(r.stage==31)
		r.rekindle()
		assert(r.stage==1 and r.damage()==7.5 and r.points()==0)
	quit()

"""the standard numbers, one place. T = thickness measured on the sheet"""
import fam
fam.SL=.32
FULL=dict(r=.4,R=.15,G=.27);LIGHT=dict(r=.3,R=.15,G=.17);ONE=dict(r=.4,R=.15,G=.17,opp=0)
OPEN=dict(r=.4,R=.15,G=.22,spread=.2);LONG=dict(FULL,n=3,opp=2);HAM=dict(b=1.,tail=6.,hills=2,R=.15,G=.17)

import math, json, random
import numpy as np
from data import *
from shapely.geometry import Polygon, LineString, Point, MultiPolygon, box as sbox
from shapely.ops import unary_union
from shapely import affinity
random.seed(7)
LAT0=39.0065; LON0=-77.3793
KX=111320*math.cos(math.radians(LAT0)); KY=110990
AX=64.10711032299379; XB=AX+270
ux=(math.sin(math.radians(XB)),math.cos(math.radians(XB))); uz=(math.sin(math.radians(XB+90)),math.cos(math.radians(XB+90)))
SHX,SHZ=-1.0,-0.5
def en(p): return ((p[0]-LON0)*KX,(p[1]-LAT0)*KY)
def G(p):
  e=en(p); return (e[0]*ux[0]+e[1]*ux[1]+SHX, e[0]*uz[0]+e[1]*uz[1]+SHZ)
def Gl(pts): return [G(p) for p in pts]
NORTH=(ux[1],uz[1])   # game-frame unit vector pointing north
def bvec(b):
  e=(math.sin(math.radians(b)),math.cos(math.radians(b))); return (e[0]*ux[0]+e[1]*ux[1], e[0]*uz[0]+e[1]*uz[1])
U=bvec(119.5); V=bvec(29.5)
def L2G(u,v): return (u*U[0]+v*V[0], u*U[1]+v*V[1])
def G2L(x,z): return (x*U[0]+z*U[1], x*V[0]+z*V[1])
X0,X1,Z0,Z1=-170,126,-150,216
BOUNDS=sbox(X0,Z0,X1,Z1)
LV=4.4
FP=sbox(-24.24,-22.94,24.24,22.94)
pave=Polygon(Gl(PAVE_OUT),[Gl(h) for h in PAVE_HOLES]).buffer(0)
holes=[Polygon(Gl(h)) for h in PAVE_HOLES]
bld=Polygon(Gl(BLD))
pav=Polygon(Gl(PAVILION))
road_pts=Gl(ROADS['Sugarland Rd']); road=LineString(road_pts)
land_pts=Gl(ROADS['Landerset Dr'])
creeks={k:LineString(Gl(v)) for k,v in CREEK.items()}

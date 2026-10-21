import os

import matplotlib.patches as patches
import matplotlib.pyplot as plt
import numpy as np

out_dir = r'C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\reports\customer_response\images'
os.makedirs(out_dir, exist_ok=True)

# Minimalist, monochrome technical engineering style
plt.rcParams['font.family'] = 'sans-serif'
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 5), dpi=220)
fig.patch.set_facecolor('white')

# -------------------------------------------------------------
# SUBPLOT 1: FRONT FACE (BEAM ENTRANCE)
# -------------------------------------------------------------
ax1.set_facecolor('white')
ax1.set_xlim(-5, 40)
ax1.set_ylim(-6, 36)
ax1.set_aspect('equal')
ax1.axis('off')

# Front polygon (30x30 mm):
# Bottom-left: (0,0) - sharp 90°
# Top-left: (0,30) - sharp 90°
# Top-right: (25.0, 30) -> (30, 25.0) - large chamfer
# Bottom-right: (28.8, 0) -> (30, 1.2) - small chamfer
poly_front = np.array([
    [0, 0],
    [28.8, 0],
    [30, 1.2],
    [30, 25.0],
    [25.0, 30],
    [0, 30],
    [0, 0]
])

# Plate contour
patch_front = patches.Polygon(poly_front, closed=True, facecolor='#F8FAFC', edgecolor='#0F172A', lw=2.0, zorder=2)
ax1.add_patch(patch_front)

# Base line
ax1.plot([-4, 34], [0, 0], color='#475569', lw=1.2, ls=':', zorder=1)
ax1.text(15, -2.5, 'Base (0°)', ha='center', va='top', fontsize=9.5, color='#334155')

# Input Polarization: DASHED line with double arrows through center (15, 15)
ax1.annotate('', xy=(27, 15), xytext=(3, 15),
             arrowprops=dict(arrowstyle='<->', color='#0F172A', lw=2.0, ls='--', mutation_scale=16), zorder=5)
ax1.text(28.2, 15, r'$E_{\mathrm{in}}\ (0^\circ)$', va='center', ha='left', fontsize=10.5, fontweight='bold', color='#0F172A')

# Effective Optical Axis (EOA): SOLID line with arrow at 45°
ax1.plot([4, 24.5], [4, 24.5], color='#0F172A', lw=2.2, ls='-', zorder=4)
ax1.annotate('', xy=(25.0, 25.0), xytext=(21.0, 21.0),
             arrowprops=dict(arrowstyle='->', color='#0F172A', lw=2.2, mutation_scale=16), zorder=5)
ax1.text(18.5, 25.5, r'EOA ($45^\circ$)', va='bottom', ha='center', fontsize=10.5, fontweight='bold', color='#0F172A')

# 45° angle arc between horizontal and EOA
arc = patches.Arc((15, 15), 13, 13, angle=0, theta1=0, theta2=45, color='#475569', lw=1.5, zorder=4)
ax1.add_patch(arc)
ax1.text(22.2, 17.8, r'$45^\circ$', color='#0F172A', fontsize=9.5, fontweight='bold')

# Subplot 1 Title
ax1.text(15, 33.5, 'FRONT FACE (BEAM ENTRANCE)', ha='center', va='bottom',
         fontsize=11, fontweight='bold', color='#0F172A')


# -------------------------------------------------------------
# SUBPLOT 2: REAR FACE (BEAM EXIT)
# -------------------------------------------------------------
ax2.set_facecolor('white')
ax2.set_xlim(-5, 40)
ax2.set_ylim(-6, 36)
ax2.set_aspect('equal')
ax2.axis('off')

# Flipped horizontally (x -> 30 - x)
poly_rear = np.array([
    [30 - 0, 0],
    [30 - 28.8, 0],
    [30 - 30, 1.2],
    [30 - 30, 25.0],
    [30 - 25.0, 30],
    [30 - 0, 30],
    [30 - 0, 0]
])

# Plate contour
patch_rear = patches.Polygon(poly_rear, closed=True, facecolor='#F8FAFC', edgecolor='#0F172A', lw=2.0, zorder=2)
ax2.add_patch(patch_rear)

# Base line
ax2.plot([-4, 34], [0, 0], color='#475569', lw=1.2, ls=':', zorder=1)
ax2.text(15, -2.5, 'Base (0°)', ha='center', va='top', fontsize=9.5, color='#334155')

# Subplot 2 Title
ax2.text(15, 33.5, 'REAR FACE (BEAM EXIT)', ha='center', va='bottom',
         fontsize=11, fontweight='bold', color='#0F172A')

plt.tight_layout()
fig.savefig(os.path.join(out_dir, 'fig0_orientation_guide.png'), bbox_inches='tight')
plt.close(fig)

print('Updated fig0_orientation_guide.png cleanly!')

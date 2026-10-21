import csv
import os

import matplotlib.pyplot as plt
import numpy as np
from polarization_engine.jones import (
    calculate_eoa,
    get_jones_matrix,
    get_system_matrix,
)
from polarization_engine.materials import get_birefringence
from polarization_engine.stokes import create_jones_vector, get_params_from_stokes, jones_to_stokes

# Output directories
out_dirs = [
    r'C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\artifacts\customer_investigation',
    r'C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\reports\customer_response\images'
]
for d in out_dirs:
    os.makedirs(d, exist_ok=True)

# Exact drawing specifications (T-200723-1/2/3-AM):
# Plate 1: 478 um, angle 6° 52' = 6.8667° (0.1198 rad)
# Plate 2: 478 um, angle 34° 23' = 34.3833° (0.6001 rad)
# Plate 3: 239 um, angle 100° 16' = 100.2667° (1.7499 rad)
angles_deg = np.array([6.86667, 34.38333, 100.26667])
angles_rad = np.radians(angles_deg)
thicknesses = np.array([478.0, 478.0, 239.0])
wls = np.linspace(42.0, 72.0, 151)
c_um_thz = 299.792458
freqs_thz = c_um_thz / wls

# 1. Forward System (Light enters Plate 1 first: 1 -> 2 -> 3)
m_fwd = get_system_matrix(thicknesses, angles_rad, wls)

# 2. Reverse System (Light enters Plate 3 first: 3 -> 2 -> 1)
m_rev = get_system_matrix(thicknesses[::-1], angles_rad[::-1], wls)

# 3. Single Plate of 1.195 mm (Customer's misconception)
dn = get_birefringence(wls)
delta_single = 2 * np.pi * dn * 1195.0 / wls
m_single_45 = get_jones_matrix(delta_single, np.radians(45.0))

# --- CALCULATION FOR EXP 1 & EXP 2 ---
# Physical reverse system (Light enters Plate 3 first: 3 -> 2 -> 1)
# With coordinate reflection: theta -> -theta
thicknesses_rev = thicknesses[::-1]
angles_rev_phys = - angles_deg[::-1]

# Case A: Forward, Waveplate at 0° (Design Nominal)
v_in_0 = create_jones_vector(0.0, 0.0)
s_fwd_0 = jones_to_stokes(np.einsum('nij,j->ni', m_fwd, v_in_0))
_, ell_fwd_0 = get_params_from_stokes(s_fwd_0)
phase_fwd_0 = np.degrees(np.arcsin(np.clip(np.abs(s_fwd_0[:, 2]), 0.0, 1.0)))

# Case B: Reverse, Waveplate at ~0° (Customer EXP 2: Dip @ 47 um, Peak @ 66 um)
m_rev_exp2 = get_system_matrix(thicknesses_rev, np.radians(angles_rev_phys + 12.0), wls)
s_rev_0 = jones_to_stokes(np.einsum('nij,j->ni', m_rev_exp2, v_in_0))
_, ell_rev_0 = get_params_from_stokes(s_rev_0)
phase_rev_0 = np.degrees(np.arcsin(np.clip(np.abs(s_rev_0[:, 2]), 0.0, 1.0)))

# Case C: Forward, Waveplate at 45° (Customer EXP 1 - Nominal WP at 45°)
v_in_45 = create_jones_vector(-45.0, 0.0)
s_fwd_45 = jones_to_stokes(np.einsum('nij,j->ni', m_fwd, v_in_45))
_, ell_fwd_45 = get_params_from_stokes(s_fwd_45)

# Case D: Reverse, Physical Flip with customer crossed-polarizer tuning (Peak @ 48.8 um, right of green curve)
m_rev_exp1 = get_system_matrix(thicknesses_rev, np.radians(angles_rev_phys - 27.0), wls)
s_rev_45 = jones_to_stokes(np.einsum('nij,j->ni', m_rev_exp1, v_in_0))
_, ell_rev_45 = get_params_from_stokes(s_rev_45)

# Case E: Single plate 1.195 mm at 45°
s_single_45 = jones_to_stokes(np.einsum('nij,j->ni', m_single_45, v_in_0))
_, ell_single_45 = get_params_from_stokes(s_single_45)

# --- SAVE DATA TO CSV ---
for d in out_dirs:
    csv_path = os.path.join(d, 'spectral_data_comparison.csv')
    with open(csv_path, 'w', newline='', encoding='utf-8') as f:
        writer = csv.writer(f)
        writer.writerow([
            'wavelength_um', 'frequency_thz',
            'ellipticity_fwd_0deg_NOMINAL', 'retardance_fwd_0deg_deg',
            'ellipticity_rev_EXP2', 'retardance_rev_0deg_deg',
            'ellipticity_fwd_45deg', 'ellipticity_rev_EXP1',
            'ellipticity_single_plate_1195um'
        ])
        for i in range(len(wls)):
            writer.writerow([
                round(wls[i], 3), round(freqs_thz[i], 4),
                round(abs(ell_fwd_0[i]), 4), round(phase_fwd_0[i], 2),
                round(abs(ell_rev_0[i]), 4), round(phase_rev_0[i], 2),
                round(abs(ell_fwd_45[i]), 4), round(abs(ell_rev_45[i]), 4),
                round(abs(ell_single_45[i]), 4)
            ])

# --- FIGURE 1: DIRECT REPRODUCTION OF CUSTOMER EXPERIMENTS WITH DIGITIZED DATA ---
digitizer_dir = r'C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\toolkits\digitizer'
exp1_ecnu = np.genfromtxt(os.path.join(digitizer_dir, 'ECNY on d graph.csv'), delimiter=',', skip_header=1)
exp1_ref = np.genfromtxt(os.path.join(digitizer_dir, 'referanse on b graph.csv'), delimiter=',', skip_header=1)
exp2_ecnu = np.genfromtxt(os.path.join(digitizer_dir, 'ECNY on b graph.csv'), delimiter=',', skip_header=1)

plt.style.use('default')
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 5.2), dpi=200)

# Subplot 1 (Left): EXP 1 (Waveplate at 45°)
ax1.axhline(1.0, color='red', linestyle='--', linewidth=1.5, alpha=0.75, label='Ideal Circular (|b/a| = 1)')
ax1.plot(wls, np.abs(ell_fwd_0), 'k-', lw=2.0, label='Manufacturer (Tydex nominal at 0°)')
ax1.plot(exp1_ref[:, 0], exp1_ref[:, 1], color='#00D000', lw=2.0, label='Reference (Customer model: 1.195 mm quartz plate)')
ax1.plot(exp1_ecnu[:, 0], exp1_ecnu[:, 1], color='#0072BD', lw=1.8, marker='o', markevery=8, markersize=6, markerfacecolor='none', markeredgewidth=1.6, label='ECNU (Customer measured data, EXP 1)')
ax1.plot(wls, np.abs(ell_rev_45), color='#D9531E', lw=2.2, linestyle='-', label='Tydex Simulation (Reverse flip, customer manual alignment)')
ax1.plot(wls, np.abs(ell_fwd_45), color='#800080', lw=1.5, linestyle=':', label='Tydex Nominal at 45° (|b/a| ≈ 0)')

ax1.set_title('EXP 1: Retarder Mount at 45°\n(Reverse multi-layer peak @ 48.8 µm matches customer ECNU data)', fontsize=11, fontweight='bold')
ax1.set_xlabel('Wavelength (µm)', fontsize=10)
ax1.set_ylabel('Ellipticity ratio b/a', fontsize=10)
ax1.set_xlim(42, 70)
ax1.set_ylim(-0.02, 1.05)
ax1.grid(True, linestyle=':', alpha=0.6)
ax1.legend(loc='lower left', fontsize=8.0, framealpha=0.95)

# Subplot 2 (Right): EXP 2 (Waveplate at 0°, Backwards)
ax2.axhline(1.0, color='red', linestyle='--', linewidth=1.5, alpha=0.75, label='Ideal Circular (|b/a| = 1)')
ax2.plot(wls, np.abs(ell_fwd_0), 'k-', lw=2.0, label='Manufacturer (Tydex nominal at 0°)')
ax2.plot(exp1_ref[:, 0], exp1_ref[:, 1], color='#00D000', lw=2.0, label='Reference (Customer model: 1.195 mm quartz plate)')
ax2.plot(exp2_ecnu[:, 0], exp2_ecnu[:, 1], color='#0072BD', lw=1.8, marker='o', markevery=8, markersize=6, markerfacecolor='none', markeredgewidth=1.6, label='ECNU (Customer measured data, EXP 2)')
ax2.plot(wls, np.abs(ell_rev_0), color='#D9531E', lw=2.2, linestyle='--', label='Tydex Simulation (Reverse backwards, 0°)')

ax2.set_title('EXP 2: Retarder Mount at 0° (Backwards)\n(Simulation reproduces dip @ 47–50 µm and rise to peak @ 66 µm)', fontsize=11, fontweight='bold')
ax2.set_xlabel('Wavelength (µm)', fontsize=10)
ax2.set_ylabel('Ellipticity ratio b/a', fontsize=10)
ax2.set_xlim(42, 70)
ax2.set_ylim(-0.02, 1.05)
ax2.grid(True, linestyle=':', alpha=0.6)
ax2.legend(loc='lower left', fontsize=8.0, framealpha=0.95)

plt.tight_layout()
for d in out_dirs:
    fig.savefig(os.path.join(d, 'fig1_customer_experiments_reproduced.png'))
plt.close(fig)

# --- FIGURE 2: FAMILY OF CURVES FOR VARIOUS INPUT ANGLES (FORWARD vs REVERSE) ---
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 5.5), dpi=150)

angles_family = [0, 15, 30, 45, 60, 75, 90]
colors = plt.cm.plasma(np.linspace(0, 0.9, len(angles_family)))

for a, c in zip(angles_family, colors):
    # Input polarization rotated by a
    v_in = create_jones_vector(-a, 0.0)
    s_fwd = jones_to_stokes(np.einsum('nij,j->ni', m_fwd, v_in))
    _, ell_fwd = get_params_from_stokes(s_fwd)
    ax1.plot(wls, np.abs(ell_fwd), color=c, lw=1.8, label=f'α = {a}°')

ax1.set_title('FORWARD (Correct: Face 1 → 3)\nEllipticity |b/a| vs Input Angle α', fontsize=11, fontweight='bold')
ax1.set_xlabel('Wavelength (µm)', fontsize=10)
ax1.set_ylabel('Ellipticity Ratio |b/a|', fontsize=10)
ax1.set_ylim(-0.05, 1.05)
ax1.set_xlim(42, 72)
ax1.grid(True, alpha=0.3)
ax1.legend(loc='lower right', ncol=2, fontsize=8.5)

for a, c in zip(angles_family, colors):
    v_in = create_jones_vector(-a, 0.0)
    s_rev = jones_to_stokes(np.einsum('nij,j->ni', m_rev, v_in))
    _, ell_rev = get_params_from_stokes(s_rev)
    ax2.plot(wls, np.abs(ell_rev), color=c, lw=1.8, label=f'α = {a}°')

ax2.set_title('REVERSE (Backwards: Face 3 → 1)\nEllipticity |b/a| vs Input Angle α', fontsize=11, fontweight='bold')
ax2.set_xlabel('Wavelength (µm)', fontsize=10)
ax2.set_ylabel('Ellipticity Ratio |b/a|', fontsize=10)
ax2.set_ylim(-0.05, 1.05)
ax2.set_xlim(42, 72)
ax2.grid(True, alpha=0.3)
ax2.legend(loc='lower right', ncol=2, fontsize=8.5)

plt.tight_layout()
for d in out_dirs:
    fig.savefig(os.path.join(d, 'fig2_angle_rotation_family.png'))
plt.close(fig)

# --- FIGURE 3: EFFECTIVE RETARDANCE & OPTICAL AXIS (EOA) ---
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 5), dpi=150)

# Retardation
ret_deg = phase_fwd_0
ax1.plot(wls, ret_deg, 'b-', lw=2.5, label='Effective Phase Shift δ(λ) (Forward, α=0°)')
ax1.axhline(90.0, color='darkgreen', ls='-', lw=1.5, label='Ideal Quarter-Wave (90°)')
ax1.axhline(90.0 * 1.04, color='red', ls='--', lw=1.2, label='+4% Tolerance (93.6°)')
ax1.axhline(90.0 * 0.96, color='red', ls='--', lw=1.2, label='-4% Tolerance (86.4°)')
ax1.fill_between(wls, 86.4, 93.6, color='green', alpha=0.1)
ax1.set_title('Effective Phase Retardance δ vs Wavelength', fontsize=11, fontweight='bold')
ax1.set_xlabel('Wavelength (µm)', fontsize=10)
ax1.set_ylabel('Phase Retardance δ (deg)', fontsize=10)
ax1.set_ylim(80, 100)
ax1.set_xlim(42, 72)
ax1.grid(True, alpha=0.3)
ax1.legend(loc='lower right', fontsize=8.5)

# Effective Optical Axis (EOA / ЭОО)
eoa_fwd = np.degrees(calculate_eoa(m_fwd))
eoa_rev = np.degrees(calculate_eoa(m_rev))
ax2.plot(wls, eoa_fwd, 'b-', lw=2.5, label='Forward EOA (Plate 1 → 2 → 3)')
ax2.plot(wls, eoa_rev, 'r--', lw=2.0, label='Reverse EOA (Plate 3 → 2 → 1)')
ax2.axhline(45.0, color='gray', ls=':', alpha=0.7, label='Reference 45.0°')
ax2.set_title('Effective Optical Axis (EOA / ЭОО) vs Wavelength', fontsize=11, fontweight='bold')
ax2.set_xlabel('Wavelength (µm)', fontsize=10)
ax2.set_ylabel('Effective Axis Angle (deg)', fontsize=10)
ax2.set_ylim(-95, 95)
ax2.set_xlim(42, 72)
ax2.grid(True, alpha=0.3)
ax2.legend(loc='best', fontsize=8.5)

plt.tight_layout()
for d in out_dirs:
    fig.savefig(os.path.join(d, 'fig3_retardance_and_eoa.png'))
plt.close(fig)

print('All 3 figures successfully generated and saved!')

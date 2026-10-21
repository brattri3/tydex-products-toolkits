import os
import shutil
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import numpy as np

def generate_orientation_guide():
    # Plate geometry: 30x30 mm with drawing chamfers (00017-ДШ-005-СБ)
    # Centered at (0, 0) -> [-15, 15] x [-15, 15]
    pts_unrotated = np.array([
        [-15.0, -15.0],     # 1. bottom-left (sharp 90°)
        [-15.0, 12.0],      # 2. left edge
        [-12.0, 15.0],      # 3. top-left chamfer (3x45°)
        [13.5, 15.0],       # 4. top edge
        [15.0, 13.5],       # 5. top-right chamfer (1.5x45°)
        [15.0, -14.5],      # 6. right edge
        [14.5, -15.0],      # 7. bottom-right chamfer (0.5x45°)
        [-15.0, -15.0]      # 8. back to bottom-left
    ])

    eoa_deg = 83.4
    eoa_rad = np.radians(eoa_deg)
    ang_lcp = np.radians(38.4)
    ang_rcp = np.radians(128.4)

    fig, ((ax1, ax2), (ax3, ax4)) = plt.subplots(2, 2, figsize=(16.0, 15.0), dpi=220)
    fig.patch.set_facecolor('white')

    # ==============================================================================
    # 1. ПАНЕЛЬ 1: БАЗИС ДЕТАЛИ (БЕЗ ПОВОРОТА)
    # ==============================================================================
    ax1.set_facecolor('white')
    ax1.set_xlim(-28, 28)
    ax1.set_ylim(-26, 26)
    ax1.set_aspect('equal')
    ax1.axis('off')
    ax1.set_title('1. Базис детали (без поворота)\nРабочие направления поляризации (±45° к EOA)',
                  fontsize=12, fontweight='bold', pad=12)

    plate1 = patches.Polygon(pts_unrotated, closed=True, facecolor='#EEF5FB', edgecolor='#1F4E79', lw=2.4)
    ax1.add_patch(plate1)

    # Base edge line B
    ax1.plot([-22, 22], [-15, -15], color='#1F4E79', ls='-', lw=2.2)
    ax1.text(0, -18.0, 'Базовая нижняя грань Б (0°)', ha='center', va='top',
             fontsize=11, fontweight='bold', color='#1F4E79')

    cx, cy = 0.0, 0.0
    ax1.plot(cx, cy, 'ko', ms=4.5, zorder=6)
    ax1.plot([-22, 22], [cy, cy], color='gray', ls=':', lw=1.3)

    # EOA (Effective Optical Axis)
    L_eoa = 14.5
    ax1.arrow(cx, cy, L_eoa*np.cos(eoa_rad), L_eoa*np.sin(eoa_rad),
              head_width=1.2, head_length=1.5, fc='#D9381E', ec='#D9381E', lw=2.5, zorder=6)
    ax1.plot([cx, cx - L_eoa*np.cos(eoa_rad)], [cy, cy - L_eoa*np.sin(eoa_rad)],
             color='#D9381E', ls='--', lw=1.4, zorder=5)

    ax1.text(cx + (L_eoa+2.2)*np.cos(eoa_rad), cy + (L_eoa+2.2)*np.sin(eoa_rad) + 0.6,
             'Эффективная ось (EOA)\n83°24\'',
             color='#D9381E', fontsize=9.5, fontweight='bold', ha='center', va='bottom',
             bbox=dict(boxstyle='round,pad=0.25', facecolor='white', edgecolor='#D9381E', alpha=0.92, lw=1.0), zorder=7)

    # EOA arc 83°24'
    r_eoa = 9.8
    th_arc = np.linspace(0, eoa_rad, 45)
    ax1.plot(cx + r_eoa*np.cos(th_arc), cy + r_eoa*np.sin(th_arc), color='#D9381E', lw=1.4)
    ax1.text(cx + 11.2*np.cos(np.radians(68)), cy + 11.2*np.sin(np.radians(68)), '83°24\'',
             color='#D9381E', fontsize=9.2, fontweight='bold')

    # LCP dash-dot line
    L_line = 22.5
    ax1.plot([cx - L_line*np.cos(ang_lcp), cx + L_line*np.cos(ang_lcp)],
             [cy - L_line*np.sin(ang_lcp), cy + L_line*np.sin(ang_lcp)],
             color='#2E7D32', ls='-.', lw=1.3, zorder=5)

    ax1.text(cx + (L_line+0.6)*np.cos(ang_lcp), cy + (L_line+0.6)*np.sin(ang_lcp),
             'Ein для LCP\n(38°24\')', color='#2E7D32', fontsize=9.0, fontweight='bold', ha='left', va='bottom',
             bbox=dict(boxstyle='round,pad=0.25', facecolor='white', edgecolor='#2E7D32', alpha=0.95, lw=1.0), zorder=7)

    # Arc 38°24'
    r_lcp = 6.2
    th_lcp = np.linspace(0, ang_lcp, 30)
    ax1.plot(cx + r_lcp*np.cos(th_lcp), cy + r_lcp*np.sin(th_lcp), color='#2E7D32', lw=1.3)
    ax1.text(cx + 7.4*np.cos(ang_lcp/2), cy + 7.4*np.sin(ang_lcp/2) - 0.3, '38°24\'',
             color='#2E7D32', fontsize=8.8, fontweight='bold')

    # Arc 45° between LCP and EOA in GREEN
    r_45a = 4.2
    arc_45a = np.linspace(ang_lcp, eoa_rad, 25)
    ax1.plot(cx + r_45a*np.cos(arc_45a), cy + r_45a*np.sin(arc_45a), color='#2E7D32', lw=1.4)
    ax1.text(cx + 5.2*np.cos((ang_lcp + eoa_rad)/2),
             cy + 5.2*np.sin((ang_lcp + eoa_rad)/2), '45°', color='#2E7D32', fontsize=9.0, fontweight='bold')

    # RCP dash-dot line
    ax1.plot([cx - L_line*np.cos(ang_rcp), cx + L_line*np.cos(ang_rcp)],
             [cy - L_line*np.sin(ang_rcp), cy + L_line*np.sin(ang_rcp)],
             color='#7B1FA2', ls='-.', lw=1.3, zorder=5)

    ax1.text(cx + (L_line+0.6)*np.cos(ang_rcp), cy + (L_line+0.6)*np.sin(ang_rcp),
             'Ein для RCP\n(51°36\' / 52°)', color='#7B1FA2', fontsize=9.0, fontweight='bold', ha='right', va='bottom',
             bbox=dict(boxstyle='round,pad=0.25', facecolor='white', edgecolor='#7B1FA2', alpha=0.95, lw=1.0), zorder=7)

    # Arc 45° between EOA and RCP in PURPLE
    r_45b = 4.2
    arc_45b = np.linspace(eoa_rad, ang_rcp, 25)
    ax1.plot(cx + r_45b*np.cos(arc_45b), cy + r_45b*np.sin(arc_45b), color='#7B1FA2', lw=1.4)
    ax1.text(cx + 5.2*np.cos((eoa_rad + ang_rcp)/2),
             cy + 5.2*np.sin((eoa_rad + ang_rcp)/2), '45°', color='#7B1FA2', fontsize=9.0, fontweight='bold')

    # Arc for 51°36' from negative X
    th_rcp_left = np.linspace(np.pi, ang_rcp, 30)
    r_rcp_left = 6.2
    ax1.plot(cx + r_rcp_left*np.cos(th_rcp_left), cy + r_rcp_left*np.sin(th_rcp_left), color='#7B1FA2', lw=1.3)
    ax1.text(cx + 7.5*np.cos((np.pi + ang_rcp)/2), cy + 7.5*np.sin((np.pi + ang_rcp)/2) - 0.3, '51°36\'',
             color='#7B1FA2', fontsize=8.8, fontweight='bold', ha='right')

    # ==============================================================================
    # 2. ПАНЕЛЬ 2: ВИД СБОКУ (ОРИЕНТАЦИЯ СЛОЕВ)
    # ==============================================================================
    ax2.set_facecolor('white')
    ax2.set_xlim(-24, 24)
    ax2.set_ylim(-26, 26)
    ax2.set_aspect('equal')
    ax2.axis('off')
    ax2.set_title('2. Вид сбоку\n(ориентация слоев)', fontsize=12, fontweight='bold', pad=12)

    h = 30.0
    y0 = -15.0

    scale_w = 4.0
    w1 = 0.94 * scale_w
    w2 = 0.94 * scale_w
    w3 = 0.46 * scale_w
    total_w = w1 + w2 + w3
    x0 = -total_w / 2

    r1 = patches.Rectangle((x0, y0), w1, h, facecolor='#B8CCE4', edgecolor='#1F4E79', lw=1.8)
    r2 = patches.Rectangle((x0 + w1, y0), w2, h, facecolor='#D5E2F0', edgecolor='#1F4E79', lw=1.8)
    r3 = patches.Rectangle((x0 + w1 + w2, y0), w3, h, facecolor='#EDF3F9', edgecolor='#1F4E79', lw=1.8)
    ax2.add_patch(r1)
    ax2.add_patch(r2)
    ax2.add_patch(r3)

    ax2.text(x0 + w1/2, y0 - 2.0, 'поз. 1', ha='center', va='top', fontsize=9.5, color='#1F4E79', fontweight='bold')
    ax2.text(x0 + w1 + w2/2, y0 + h + 2.0, 'поз. 2', ha='center', va='bottom', fontsize=9.5, color='#1F4E79', fontweight='bold')
    ax2.text(x0 + w1 + w2 + w3/2, y0 - 2.0, 'поз. 3', ha='center', va='top', fontsize=9.5, color='#1F4E79', fontweight='bold')

    # Arrow for beam entrance
    ax2.arrow(x0 - 7.5, 0, 5.5, 0, head_width=2.2, head_length=1.6, fc='#D9381E', ec='#D9381E', lw=3.2, zorder=6)
    ax2.text(x0 - 4.5, 3.2, 'Вход луча', color='#D9381E', fontsize=11, fontweight='bold', ha='center')

    # Labels for front and back faces
    ax2.text(x0 - 1.0, y0 + h/2 - 5.5, 'Лицевая сторона\n(толстый слой)', color='#1F4E79', fontsize=9.0, ha='right', va='center', style='italic')
    ax2.text(x0 + total_w + 1.2, y0 + h/2, 'Обратная сторона\n(тонкий слой)', color='#546E7A', fontsize=9.0, ha='left', va='center', style='italic')

    # ==============================================================================
    # 3. ПАНЕЛЬ 3: УСТАНОВКА В СПЕКТРОМЕТРЕ — РЕЖИМ RCP (+52°)
    # ==============================================================================
    ax3.set_facecolor('white')
    ax3.set_xlim(-28, 28)
    ax3.set_ylim(-26, 26)
    ax3.set_aspect('equal')
    ax3.axis('off')
    ax3.set_title('3. Установка в спектрометре — Режим RCP\nПоворот ротатора на +52° (против часовой стрелки)',
                  fontsize=12, fontweight='bold', pad=12)

    alpha_rcp = 52.0
    rad_rcp = np.radians(alpha_rcp)
    R_rcp = np.array([[np.cos(rad_rcp), -np.sin(rad_rcp)], [np.sin(rad_rcp), np.cos(rad_rcp)]])
    pts_rot_rcp = (R_rcp @ pts_unrotated.T).T

    R_rotator = 22.0
    rotator_circle1 = patches.Circle((0, 0), R_rotator, edgecolor='#A0B2C6', facecolor='none', ls=':', lw=1.4, zorder=2)
    ax3.add_patch(rotator_circle1)
    ax3.text(0, 23.0, 'Оправа ротатора', color='#708090', fontsize=9.5, ha='center', va='bottom')

    plate3 = patches.Polygon(pts_rot_rcp, closed=True, facecolor='#EEF5FB', edgecolor='#1F4E79', lw=2.4, zorder=3)
    ax3.add_patch(plate3)

    # Line parallel to base edge B through center: dotted gray matching Drawing 1
    u_b3 = np.array([np.cos(rad_rcp), np.sin(rad_rcp)])
    ax3.plot([-22*u_b3[0], 22*u_b3[0]], [-22*u_b3[1], 22*u_b3[1]], color='gray', ls=':', lw=1.3, zorder=4)

    # Purple dash-dot line along horizontal axis (Ein for RCP), matching Drawing 1 style
    L_line_rot = 22.5
    ax3.plot([-L_line_rot, L_line_rot], [0, 0], color='#7B1FA2', ls='-.', lw=1.3, zorder=5)
    ax3.text(L_line_rot + 0.6, 0.4, 'Ein (горизонт)', color='#7B1FA2', fontsize=9.0, fontweight='bold', ha='left', va='bottom',
             bbox=dict(boxstyle='round,pad=0.25', facecolor='white', edgecolor='#7B1FA2', alpha=0.95, lw=1.0), zorder=7)

    ax3.plot(0, 0, 'ko', ms=4.5, zorder=6)

    # Rotator arc ON THE ROTATOR CIRCLE with ARROW showing CCW direction
    th_arc3 = np.linspace(0, rad_rcp, 50)
    ax3.plot(R_rotator * np.cos(th_arc3), R_rotator * np.sin(th_arc3), color='#7B1FA2', lw=2.8, zorder=8)
    tangent3 = np.array([-np.sin(rad_rcp), np.cos(rad_rcp)])
    end_pt3 = np.array([R_rotator * np.cos(rad_rcp), R_rotator * np.sin(rad_rcp)])
    ax3.annotate('', xy=end_pt3 + 0.1*tangent3, xytext=end_pt3 - 2.0*tangent3,
                 arrowprops=dict(arrowstyle='->,head_width=0.45,head_length=0.7', color='#7B1FA2', lw=2.6), zorder=9)

    label_pos3 = (R_rotator + 3.4) * np.array([np.cos(rad_rcp/2), np.sin(rad_rcp/2)])
    ax3.text(label_pos3[0], label_pos3[1], '+52° (RCP)', color='#7B1FA2', fontsize=11.0, fontweight='bold',
             ha='left', va='center', bbox=dict(boxstyle='round,pad=0.25', facecolor='white', edgecolor='#7B1FA2', alpha=0.95, lw=1.0), zorder=9)

    # Rotated EOA in RCP mode: red arrow, NO 'EOA' text
    eoa_rcp_rad = np.radians(135.0)
    ax3.arrow(0, 0, 13.5*np.cos(eoa_rcp_rad), 13.5*np.sin(eoa_rcp_rad),
              head_width=1.1, head_length=1.4, fc='#D9381E', ec='#D9381E', lw=2.0, zorder=6)
    ax3.plot([0, -9.0*np.cos(eoa_rcp_rad)], [0, -9.0*np.sin(eoa_rcp_rad)], color='#D9381E', ls='--', lw=1.3, zorder=5)

    # ==============================================================================
    # 4. ПАНЕЛЬ 4: УСТАНОВКА В СПЕКТРОМЕТРЕ — РЕЖИМ LCP (-38°)
    # ==============================================================================
    ax4.set_facecolor('white')
    ax4.set_xlim(-28, 28)
    ax4.set_ylim(-26, 26)
    ax4.set_aspect('equal')
    ax4.axis('off')
    ax4.set_title('4. Установка в спектрометре — Режим LCP\nПоворот ротатора на -38° (по часовой стрелке)',
                  fontsize=12, fontweight='bold', pad=12)

    alpha_lcp = -38.4
    rad_lcp = np.radians(alpha_lcp)
    R_lcp = np.array([[np.cos(rad_lcp), -np.sin(rad_lcp)], [np.sin(rad_lcp), np.cos(rad_lcp)]])
    pts_rot_lcp = (R_lcp @ pts_unrotated.T).T

    rotator_circle2 = patches.Circle((0, 0), R_rotator, edgecolor='#A0B2C6', facecolor='none', ls=':', lw=1.4, zorder=2)
    ax4.add_patch(rotator_circle2)
    ax4.text(0, 23.0, 'Оправа ротатора', color='#708090', fontsize=9.5, ha='center', va='bottom')

    plate4 = patches.Polygon(pts_rot_lcp, closed=True, facecolor='#EEF5FB', edgecolor='#1F4E79', lw=2.4, zorder=3)
    ax4.add_patch(plate4)

    # Line parallel to base edge B through center: dotted gray matching Drawing 1
    u_b4 = np.array([np.cos(rad_lcp), np.sin(rad_lcp)])
    ax4.plot([-22*u_b4[0], 22*u_b4[0]], [-22*u_b4[1], 22*u_b4[1]], color='gray', ls=':', lw=1.3, zorder=4)

    # Green dash-dot line along horizontal axis (Ein for LCP), matching Drawing 1 style
    ax4.plot([-L_line_rot, L_line_rot], [0, 0], color='#2E7D32', ls='-.', lw=1.3, zorder=5)
    ax4.text(L_line_rot + 0.6, 0.4, 'Ein (горизонт)', color='#2E7D32', fontsize=9.0, fontweight='bold', ha='left', va='bottom',
             bbox=dict(boxstyle='round,pad=0.25', facecolor='white', edgecolor='#2E7D32', alpha=0.95, lw=1.0), zorder=7)

    ax4.plot(0, 0, 'ko', ms=4.5, zorder=6)

    # Rotator arc ON THE ROTATOR CIRCLE with ARROW showing CW direction
    th_arc4 = np.linspace(0, rad_lcp, 50)
    ax4.plot(R_rotator * np.cos(th_arc4), R_rotator * np.sin(th_arc4), color='#2E7D32', lw=2.8, zorder=8)
    tangent4 = np.array([np.sin(rad_lcp), -np.cos(rad_lcp)])
    end_pt4 = np.array([R_rotator * np.cos(rad_lcp), R_rotator * np.sin(rad_lcp)])
    ax4.annotate('', xy=end_pt4 + 0.1*tangent4, xytext=end_pt4 - 2.0*tangent4,
                 arrowprops=dict(arrowstyle='->,head_width=0.45,head_length=0.7', color='#2E7D32', lw=2.6), zorder=9)

    label_pos4 = (R_rotator + 3.4) * np.array([np.cos(rad_lcp/2), np.sin(rad_lcp/2)])
    ax4.text(label_pos4[0], label_pos4[1], '-38° (LCP)', color='#2E7D32', fontsize=11.0, fontweight='bold',
             ha='left', va='center', bbox=dict(boxstyle='round,pad=0.25', facecolor='white', edgecolor='#2E7D32', alpha=0.95, lw=1.0), zorder=9)

    # Rotated EOA in LCP mode: red arrow, NO 'EOA' text
    eoa_lcp_rad = np.radians(45.0)
    ax4.arrow(0, 0, 13.5*np.cos(eoa_lcp_rad), 13.5*np.sin(eoa_lcp_rad),
              head_width=1.1, head_length=1.4, fc='#D9381E', ec='#D9381E', lw=2.0, zorder=6)
    ax4.plot([0, -9.0*np.cos(eoa_lcp_rad)], [0, -9.0*np.sin(eoa_lcp_rad)], color='#D9381E', ls='--', lw=1.3, zorder=5)

    plt.subplots_adjust(left=0.04, right=0.96, top=0.94, bottom=0.04, hspace=0.18, wspace=0.15)

    # Output paths
    p1 = r'docs\manuals\qwp_1.8_5.0_thz\images\qwp_mounting_and_orientation_guide.png'
    p2 = r'C:\Users\pop\.gemini\antigravity\brain\d2c31314-a61e-475b-9801-ab373802b052\qwp_mounting_and_orientation_guide.png'

    os.makedirs(os.path.dirname(p1), exist_ok=True)
    os.makedirs(os.path.dirname(p2), exist_ok=True)

    plt.savefig(p1)
    plt.savefig(p2)
    plt.close(fig)

    print(f'Successfully generated and saved to:\n  1. {p1}\n  2. {p2}')

if __name__ == '__main__':
    generate_orientation_guide()

# Sivi, front view (SVG). parts=True wraps sensor/controller/actuator/power groups for the sense-think-act panel.
def svg(parts=False, w=320):
    def grp(p, body):
        return f'<g class="part" data-p="{p}">{body}</g>' if parts else body
    body = '<rect x="70" y="92" width="180" height="150" rx="34" fill="#1a1aa3" stroke="#13203a" stroke-width="6"/>' \
           '<rect x="96" y="200" width="128" height="22" rx="11" fill="#2f37c9"/>' \
           '<text x="160" y="217" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="16" fill="#f2b632">SVD</text>'
    visor = '<rect x="92" y="114" width="136" height="64" rx="26" fill="#f2b632" stroke="#13203a" stroke-width="5"/>' \
            '<circle cx="132" cy="146" r="12" fill="#13203a"/><circle cx="188" cy="146" r="12" fill="#13203a"/>' \
            '<circle cx="136" cy="142" r="4" fill="#fff"/><circle cx="192" cy="142" r="4" fill="#fff"/>'
    floor = '<rect x="140" y="244" width="40" height="10" rx="4" fill="#7cc4ff" stroke="#13203a" stroke-width="3"/>'
    brain = '<line x1="160" y1="92" x2="160" y2="52" stroke="#8b96ad" stroke-width="6"/><circle cx="160" cy="44" r="14" fill="#7cc4ff" stroke="#13203a" stroke-width="5"/>'
    wheels = '<rect x="40" y="170" width="34" height="80" rx="14" fill="#1b1f2a"/><rect x="246" y="170" width="34" height="80" rx="14" fill="#1b1f2a"/>' \
             '<path d="M250 120 l40 -10 l6 18 l-12 2 M290 110 l14 -6" stroke="#13203a" stroke-width="6" fill="none" stroke-linecap="round"/>'
    batt = '<rect x="22" y="104" width="34" height="56" rx="6" fill="#1d8a4e" stroke="#13203a" stroke-width="4"/><rect x="31" y="96" width="16" height="8" rx="2" fill="#13203a"/>' \
           '<path d="M39 114 l-8 18 h10 l-6 18" stroke="#fff" stroke-width="4" fill="none" stroke-linejoin="round"/><line x1="56" y1="132" x2="70" y2="132" stroke="#13203a" stroke-width="4"/>'
    s = f'<svg viewBox="0 0 320 280" width="{w}" role="img" aria-label="Sivi, the SVD STEM Institute robot" xmlns="http://www.w3.org/2000/svg">'
    s += grp('act', wheels) + grp('power', batt) + body + grp('think', brain) + grp('sense', visor + floor)
    if parts:
        s += '<g font-family="Inter,Arial,sans-serif" font-size="13" font-weight="700" fill="currentColor"><text x="160" y="22" text-anchor="middle">controller</text><text x="300" y="98" text-anchor="end">gripper</text><text x="39" y="88" text-anchor="middle">battery</text><text x="160" y="274" text-anchor="middle">floor sensor</text></g>'
    return s + '</svg>'

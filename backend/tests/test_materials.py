import numpy as np
import pytest
from backend.physics.materials import get_birefringence

def test_birefringence_scalar():
    dn = get_birefringence(200.0) # 200 um
    assert isinstance(dn, float)
    assert dn > 0

def test_birefringence_vector():
    wls = np.array([200.0, 300.0, 400.0])
    dns = get_birefringence(wls)
    assert dns.shape == (3,)
    # Dispersion check
    assert dns[0] > dns[2]

def test_birefringence_out_of_bounds():
    # Should handle or at least return something
    dn = get_birefringence(100.0) # Very high wl
    assert dn > 0

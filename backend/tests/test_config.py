import pytest
from pathlib import Path
from backend.physics.config import AppConfig, BootstrapConfig

def test_config_defaults():
    config = AppConfig()
    assert config.language == "en"
    assert len(config.thicknesses_um) == 3

def test_config_save_load(tmp_path):
    # Mock CONFIG_FILE for test
    import backend.physics.config as config_mod
    original_file = config_mod.CONFIG_FILE
    test_file = tmp_path / "test_settings.json"
    config_mod.CONFIG_FILE = test_file
    
    try:
        config = AppConfig(language="ru")
        config.bootstrap.n_iterations = 555
        config.save_to_file()
        
        assert test_file.exists()
        
        loaded = AppConfig.load_from_file()
        assert loaded.language == "ru"
        assert loaded.bootstrap.n_iterations == 555
    finally:
        config_mod.CONFIG_FILE = original_file

def test_config_reset():
    config = AppConfig(language="ru")
    config.reset_to_defaults()
    # Note: reset_to_defaults saves to file, so it might be tricky in pure unit test
    # but the logic is basically re-assigning defaults
    assert config.language == "en"

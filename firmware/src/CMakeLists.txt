idf_component_register(
    SRCS
        "main.c"
        "modem.c"
        "gnss.c"
        "ingest.c"
        "power.c"
        "config.c"
    INCLUDE_DIRS "."
    REQUIRES
        nvs_flash
        esp_hw_support
        esp_http_client
        esp-tls
        mbedtls
        driver
        log
)

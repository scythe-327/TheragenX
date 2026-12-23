package com.theragenx.caseintake;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class CaseIntakeApplication {
  public static void main(String[] args) { SpringApplication.run(CaseIntakeApplication.class, args); }
  @Bean CommandLineRunner extractionRunner() { return args -> { if (Boolean.getBoolean("case-intake.pipeline")) ExtractionPipeline.main(new String[]{System.getProperty("case-intake.catalog", "catalog/field_catalog.json"), "--lmstudio"}); }; }
}

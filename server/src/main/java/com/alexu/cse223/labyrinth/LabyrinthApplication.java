package com.alexu.cse223.labyrinth;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Entry point of the server: starts Spring Boot with the REST API. */
@SpringBootApplication
public class LabyrinthApplication {

	/** Creates the application class; Spring does this at start-up. */
	public LabyrinthApplication() {
	}

	/**
	 * Starts the server.
	 *
	 * @param args command-line arguments, passed on to Spring Boot
	 */
	public static void main(String[] args) {
		SpringApplication.run(LabyrinthApplication.class, args);
	}

}

import javafx.application.Application;
import javafx.concurrent.Worker;
import javafx.scene.Scene;
import javafx.scene.control.Alert;
import javafx.scene.control.Button;
import javafx.scene.control.ButtonType;
import javafx.scene.control.TextInputDialog;
import javafx.scene.image.Image;
import javafx.scene.web.WebEngine;
import javafx.scene.web.WebView;
import javafx.stage.Stage;

import java.net.URI;
import java.net.URL;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Optional;

//AI使用

public class Main extends Application {
    @Override
    public void start(Stage stage) throws Exception {
        WebView web = new WebView();
        WebEngine engine = web.getEngine();

        URL location = Main.class.getProtectionDomain().getCodeSource().getLocation();

        Path jarPath = Paths.get(location.toURI());
        Path appDir = jarPath.getParent();
        Path baseDir = appDir.resolve("src");
        Path html = baseDir.resolve("index.html");

        if (!html.toFile().exists()) { throw new RuntimeException("index.html not found: " + html); }

        engine.setOnAlert(event -> {
            Alert alert = new Alert(Alert.AlertType.INFORMATION);
            alert.initOwner(stage);
            alert.setTitle(stage.getTitle());
            alert.setHeaderText(null);
            alert.setGraphic(null);
            alert.setContentText(event.getData());
            Button okButton = (Button) alert.getDialogPane().lookupButton(ButtonType.OK);
            if (okButton != null) {
                okButton.setDefaultButton(false);
            }
            alert.showAndWait();
        });

        engine.setConfirmHandler(message -> {
            Alert confirm = new Alert(Alert.AlertType.CONFIRMATION);
            confirm.initOwner(stage);
            confirm.setTitle(stage.getTitle());
            confirm.setHeaderText(null);
            confirm.setGraphic(null);
            confirm.setContentText(message);
            Button okButton = (Button) confirm.getDialogPane().lookupButton(ButtonType.OK);
            if (okButton != null) {
                okButton.setDefaultButton(false);
            }
            Optional<ButtonType> result = confirm.showAndWait();
            return result.isPresent() && result.get() == ButtonType.OK;
        });

        engine.setPromptHandler(data -> {
            TextInputDialog dialog = new TextInputDialog(data.getDefaultValue());
            dialog.initOwner(stage);
            dialog.setTitle(stage.getTitle());
            dialog.setHeaderText(null);
            dialog.setGraphic(null);
            dialog.setContentText(data.getMessage());
            Button okButton = (Button) dialog.getDialogPane().lookupButton(ButtonType.OK);
            if (okButton != null) {
                okButton.setDefaultButton(false);
            }
            Optional<String> result = dialog.showAndWait();
            return result.orElse(null);
        });

        engine.getLoadWorker().stateProperty().addListener((obs, oldState, newState) -> {
            System.out.println("HTML Load: " + newState);

            if (newState == Worker.State.SUCCEEDED) {
                Object titleObj = engine.executeScript("document.title");
                System.out.println("JS document.title: " + titleObj);
                if (titleObj != null && !titleObj.toString().isBlank()) {
                    stage.setTitle(titleObj.toString().trim());
                }
            } else if (newState == Worker.State.FAILED) {
                System.out.println(engine.getLoadWorker().getException());
            }
        });

        engine.setOnError(event -> { System.out.println("WebView Error: " + event.getMessage()); });

        stage.setTitle("HTML Viewer");
        Path iconPath = baseDir.resolve("texture").resolve("app-icon.png");
        Image iconImage = new Image(iconPath.toUri().toString(), false);
        if (iconImage.isError()) {
            throw new IllegalStateException("Application icon could not be loaded: " + iconPath, iconImage.getException());
        }
        stage.getIcons().setAll(iconImage);
        engine.load(html.toUri().toString());

        stage.setScene(new Scene(web));
        stage.setMaximized(true);
        stage.show();
    }

    public static void main(String[] args) { launch(args); }
}